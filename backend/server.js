import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import dayRoutes from './routes/day.js';
import leaderboardRoutes from './routes/leaderboard.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/day', dayRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/user', userRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

// Database connection
const mongoUri = process.env.MONGODB_URI;

if (process.env.NODE_ENV !== 'test') {
  if (!mongoUri) {
    console.error('CRITICAL: MONGODB_URI is not defined in .env file!');
  } else {
    mongoose.connect(mongoUri)
      .then(() => {
        console.log('Successfully connected to MongoDB Atlas/Local.');
        app.listen(PORT, () => {
          console.log(`Server is running on port ${PORT}`);
        });
      })
      .catch((err) => {
        console.error('Error connecting to MongoDB:', err);
        process.exit(1);
      });
  }
}

export default app;
