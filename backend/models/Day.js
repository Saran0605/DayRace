import mongoose from 'mongoose';

const linkSchema = new mongoose.Schema({
  title: { type: String, required: true },
  url: { type: String, required: true }
}, { _id: false });

const taskSchema = new mongoose.Schema({
  taskId: {
    type: String,
    required: true
  },
  taskName: {
    type: String,
    required: true,
    trim: true
  },
  startTime: {
    type: String, // format "HH:MM"
    required: true
  },
  duration: {
    type: Number, // duration in minutes
    required: true
  },
  links: [linkSchema],
  status: {
    type: String,
    enum: ['pending', 'active', 'done', 'failed'],
    default: 'pending'
  },
  distractionStrikes: {
    type: Number,
    default: 0
  }
});

const daySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String, // "YYYY-MM-DD" format
    required: true
  },
  dayStatus: {
    type: String,
    enum: ['in-progress', 'success', 'partial'],
    default: 'in-progress'
  },
  tasks: [taskSchema]
}, { timestamps: true });

// Ensure a user can only have one day document per date
daySchema.index({ userId: 1, date: 1 }, { unique: true });

const Day = mongoose.model('Day', daySchema);
export default Day;
