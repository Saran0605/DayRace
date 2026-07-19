import express from 'express';
import Day from '../models/Day.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// GET /api/leaderboard/today
// Query params: date (optional, defaults to server local date)
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const date = req.query.date || getLocalDateString();

    // Find all day documents for the given date, and populate user name/streak
    const days = await Day.find({ date })
      .populate('userId', 'name streak')
      .lean();

    // Map to a clean response format
    const leaderboard = days.map(day => ({
      userId: day.userId?._id || 'unknown',
      name: day.userId?.name || 'Anonymous User',
      streak: day.userId?.streak || 0,
      tasks: day.tasks.map(t => ({
        taskId: t.taskId,
        taskName: t.taskName,
        status: t.status
      })),
      dayStatus: day.dayStatus
    }));

    // Sort leaderboard by completed tasks percentage, then by streak
    leaderboard.sort((a, b) => {
      const getCompletionRate = (item) => {
        if (!item.tasks.length) return 0;
        const completed = item.tasks.filter(t => t.status === 'done').length;
        return completed / item.tasks.length;
      };

      const diff = getCompletionRate(b) - getCompletionRate(a);
      if (Math.abs(diff) > 0.01) return diff; // Sort by completion rate
      return b.streak - a.streak; // Tie breaker by streak
    });

    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export default router;
