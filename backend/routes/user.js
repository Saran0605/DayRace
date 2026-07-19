import express from 'express';
import User from '../models/User.js';
import Day from '../models/Day.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// GET /api/user/search?username=...
// Search for other users to add as friends
router.get('/search', authMiddleware, async (req, res) => {
  const { username } = req.query;
  if (!username) {
    return res.status(400).json({ message: 'Username query parameter is required' });
  }

  try {
    const currentUser = await User.findById(req.userId);
    // Find users containing search string, excluding current user
    const users = await User.find({
      name: { $regex: username, $options: 'i' },
      _id: { $ne: req.userId }
    }).select('_id name streak friends');

    const searchResults = users.map(u => {
      const isFriend = currentUser.friends.some(id => id.toString() === u._id.toString());
      return {
        _id: u._id,
        name: u.name,
        streak: u.streak,
        isFriend
      };
    });

    res.json(searchResults);
  } catch (err) {
    console.error('Error searching users:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/user/friends/add
// Add a user to the friend list (bi-directional relationship)
router.post('/friends/add', authMiddleware, async (req, res) => {
  const { friendId } = req.body;
  if (!friendId) {
    return res.status(400).json({ message: 'Friend ID is required' });
  }

  try {
    if (friendId === req.userId) {
      return res.status(400).json({ message: 'You cannot add yourself as a friend' });
    }

    const currentUser = await User.findById(req.userId);
    const friendUser = await User.findById(friendId);

    if (!friendUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    let added = false;
    const isFriendOfCurrent = currentUser.friends.some(id => id.toString() === friendId.toString());
    if (!isFriendOfCurrent) {
      currentUser.friends.push(friendId);
      await currentUser.save();
      added = true;
    }

    const isFriendOfFriend = friendUser.friends.some(id => id.toString() === req.userId.toString());
    if (!isFriendOfFriend) {
      friendUser.friends.push(req.userId);
      await friendUser.save();
    }

    res.json({ message: added ? 'Friend added successfully' : 'Already friends', friends: currentUser.friends });
  } catch (err) {
    console.error('Error adding friend:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/user/friends
// List friends and their current day task statistics
router.get('/friends', authMiddleware, async (req, res) => {
  const localDate = req.query.date || new Date().toISOString().split('T')[0];

  try {
    const user = await User.findById(req.userId).populate('friends', '_id name streak');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const friendsList = user.friends || [];

    // Filter out duplicates and null references
    const uniqueFriends = [];
    const seen = new Set();
    for (const friend of friendsList) {
      if (friend && friend._id) {
        const friendIdStr = friend._id.toString();
        if (!seen.has(friendIdStr)) {
          seen.add(friendIdStr);
          uniqueFriends.push(friend);
        }
      }
    }

    // Auto-clean database if duplicates were detected
    if (uniqueFriends.length !== friendsList.length) {
      user.friends = uniqueFriends.map(f => f._id);
      await user.save();
    }

    const friendsWithProgress = await Promise.all(uniqueFriends.map(async (friend) => {
      const friendDay = await Day.findOne({ userId: friend._id, date: localDate });
      return {
        _id: friend._id,
        name: friend.name,
        streak: friend.streak,
        tasks: friendDay ? friendDay.tasks : []
      };
    }));

    res.json(friendsWithProgress);
  } catch (err) {
    console.error('Error retrieving friends progress:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/user/stats
// Aggregate completed/failed counts for weekly & monthly graphs
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const days = await Day.find({ userId: req.userId }).sort({ date: 1 });
    
    let totalCompleted = 0;
    let totalFailed = 0;

    days.forEach(day => {
      day.tasks.forEach(t => {
        if (t.status === 'done') totalCompleted++;
        if (t.status === 'failed') totalFailed++;
      });
    });

    // Weekly statistics (past 7 days calendar view)
    const weeklyStats = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayDoc = days.find(day => day.date === dateStr);
      
      let completed = 0;
      let failed = 0;
      if (dayDoc) {
        dayDoc.tasks.forEach(t => {
          if (t.status === 'done') completed++;
          if (t.status === 'failed') failed++;
        });
      }
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      weeklyStats.push({ label, completed, failed, date: dateStr });
    }

    // Monthly statistics (past 4 weeks)
    const monthlyStats = [];
    for (let i = 3; i >= 0; i--) {
      let completed = 0;
      let failed = 0;
      const startDay = i * 7 + 6;
      const endDay = i * 7;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - startDay);
      const endDate = new Date();
      endDate.setDate(endDate.getDate() - endDay);

      const label = `Week ${4 - i}`;
      const startStr = startDate.toISOString().split('T')[0];
      const endStr = endDate.toISOString().split('T')[0];

      days.forEach(day => {
        if (day.date >= startStr && day.date <= endStr) {
          day.tasks.forEach(t => {
            if (t.status === 'done') completed++;
            if (t.status === 'failed') failed++;
          });
        }
      });

      monthlyStats.push({ label, completed, failed });
    }

    res.json({
      totalCompleted,
      totalFailed,
      weeklyStats,
      monthlyStats
    });
  } catch (err) {
    console.error('Error fetching statistics:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/user/history
// Chronological listing of past day plans and task logs
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const days = await Day.find({ userId: req.userId }).sort({ date: -1 });
    res.json(days);
  } catch (err) {
    console.error('Error retrieving task history:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
