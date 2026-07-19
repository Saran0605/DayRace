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

// POST /api/day/start
// Body: { date, tasks: [ { taskName, startTime, duration, links: [{title, url}] } ] }
router.post('/start', authMiddleware, async (req, res) => {
  try {
    const { date, tasks } = req.body;
    const userId = req.userId;

    if (!date || !tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ message: 'Date and tasks array are required' });
    }

    // Check if day already exists
    const existingDay = await Day.findOne({ userId, date });
    if (existingDay) {
      return res.status(400).json({ message: 'Day has already been started for this date', day: existingDay });
    }

    // Format tasks and add IDs
    const formattedTasks = tasks.map((task, index) => ({
      taskId: `task_${Date.now()}_${index}`,
      taskName: task.taskName,
      startTime: task.startTime,
      duration: task.duration,
      links: task.links || [],
      status: 'pending',
      distractionStrikes: 0
    }));

    // Sort chronologically by start time
    formattedTasks.sort((a, b) => a.startTime.localeCompare(b.startTime));

    const newDay = new Day({
      userId,
      date,
      dayStatus: 'in-progress',
      tasks: formattedTasks
    });

    await newDay.save();
    res.status(201).json(newDay);
  } catch (error) {
    console.error('Error starting day:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /api/day/today
// Query params: date (optional, defaults to server local date)
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const date = req.query.date || getLocalDateString();

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'No day planner found for today', started: false });
    }

    res.json({ day, started: true });
  } catch (error) {
    console.error('Error fetching today\'s day:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/task/add
// Body: { date, taskName, startTime, duration, links }
router.post('/task/add', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { date, taskName, startTime, duration, links } = req.body;

    if (!date || !taskName || !startTime || !duration) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found. Start the day first.' });
    }

    // Create new task object
    const newTask = {
      taskId: `task_${Date.now()}_${day.tasks.length}`,
      taskName,
      startTime,
      duration: Number(duration),
      links: links || [],
      status: 'pending',
      distractionStrikes: 0
    };

    // Add and sort chronologically by startTime
    day.tasks.push(newTask);
    day.tasks.sort((a, b) => a.startTime.localeCompare(b.startTime));

    // If day was previously ended (success/partial), let's set it back to in-progress
    // if there are pending/active tasks now
    const hasUnfinished = day.tasks.some(t => t.status === 'pending' || t.status === 'active');
    if (hasUnfinished) {
      day.dayStatus = 'in-progress';
    }

    await day.save();
    
    const user = await User.findById(userId);
    res.status(201).json({ day, streak: user ? user.streak : 0 });
  } catch (error) {
    console.error('Error adding task during day:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});


// POST /api/day/task/:id/complete
// Body: { date }
router.post('/task/:id/complete', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const taskId = req.params.id;
    const date = req.body.date || getLocalDateString();

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    const task = day.tasks.find(t => t.taskId === taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = 'done';
    
    // Check if all tasks are completed or failed to automatically trigger end of day
    const allEnded = day.tasks.every(t => t.status === 'done' || t.status === 'failed');
    if (allEnded) {
      const allSuccess = day.tasks.every(t => t.status === 'done');
      day.dayStatus = allSuccess ? 'success' : 'partial';

      // Update user streak
      const user = await User.findById(userId);
      if (user) {
        if (allSuccess) {
          user.streak += 1;
        } else {
          user.streak = 0; // Reset streak if partial/fail
        }
        await user.save();
      }
    }

    await day.save();
    
    // Fetch updated user streak
    const user = await User.findById(userId);
    res.json({ day, streak: user ? user.streak : 0 });
  } catch (error) {
    console.error('Error completing task:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/task/:id/fail
// Body: { date, strikes } (strikes optional, to update final count if failed from strikes)
router.post('/task/:id/fail', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const taskId = req.params.id;
    const date = req.body.date || getLocalDateString();
    const { strikes } = req.body;

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    const task = day.tasks.find(t => t.taskId === taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = 'failed';
    if (typeof strikes === 'number') {
      task.distractionStrikes = strikes;
    }

    // Check if all tasks are completed or failed to automatically trigger end of day
    const allEnded = day.tasks.every(t => t.status === 'done' || t.status === 'failed');
    if (allEnded) {
      day.dayStatus = 'partial'; // Can't be success if one failed

      // Reset user streak
      const user = await User.findById(userId);
      if (user) {
        user.streak = 0;
        await user.save();
      }
    }

    await day.save();
    const user = await User.findById(userId);
    res.json({ day, streak: user ? user.streak : 0 });
  } catch (error) {
    console.error('Error failing task:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/task/:id/strike
// Body: { date, strikes }
router.post('/task/:id/strike', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const taskId = req.params.id;
    const date = req.body.date || getLocalDateString();
    const { strikes } = req.body;

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    const task = day.tasks.find(t => t.taskId === taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.distractionStrikes = strikes;
    
    // If strikes reach 2, mark as failed
    if (strikes >= 2) {
      task.status = 'failed';
      
      const allEnded = day.tasks.every(t => t.status === 'done' || t.status === 'failed');
      if (allEnded) {
        day.dayStatus = 'partial';
        const user = await User.findById(userId);
        if (user) {
          user.streak = 0;
          await user.save();
        }
      }
    }

    await day.save();
    const user = await User.findById(userId);
    res.json({ day, streak: user ? user.streak : 0 });
  } catch (error) {
    console.error('Error logging task strike:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/task/:id/start
// Body: { date }
router.post('/task/:id/start', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const taskId = req.params.id;
    const date = req.body.date || getLocalDateString();

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    // Reset other active tasks to pending so only one is active at a time
    day.tasks.forEach(t => {
      if (t.status === 'active') {
        t.status = 'pending';
      }
    });

    const task = day.tasks.find(t => t.taskId === taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = 'active';
    await day.save();
    res.json({ day });
  } catch (error) {
    console.error('Error starting task:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/task/:id/extend
// Body: { date, minutes }
router.post('/task/:id/extend', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const taskId = req.params.id;
    const date = req.body.date || getLocalDateString();
    const { minutes } = req.body;

    if (!minutes || typeof minutes !== 'number') {
      return res.status(400).json({ message: 'Invalid or missing extension minutes' });
    }

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    const task = day.tasks.find(t => t.taskId === taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.duration = (task.duration || 30) + minutes;
    await day.save();
    res.json({ day });
  } catch (error) {
    console.error('Error extending task:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /api/day/end
// Body: { date }
// Manually end the day before all tasks completed
router.post('/end', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const date = req.body.date || getLocalDateString();

    const day = await Day.findOne({ userId, date });
    if (!day) {
      return res.status(404).json({ message: 'Day document not found' });
    }

    // Check statuses
    let allSuccess = true;
    day.tasks.forEach(task => {
      if (task.status === 'pending' || task.status === 'active') {
        task.status = 'failed'; // Unfinished tasks automatically fail at EOD
      }
      if (task.status !== 'done') {
        allSuccess = false;
      }
    });

    day.dayStatus = allSuccess ? 'success' : 'partial';

    // Update user streak
    const user = await User.findById(userId);
    if (user) {
      if (allSuccess) {
        user.streak += 1;
      } else {
        user.streak = 0;
      }
      await user.save();
    }

    await day.save();
    res.json({ day, streak: user ? user.streak : 0 });
  } catch (error) {
    console.error('Error ending day:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export default router;
