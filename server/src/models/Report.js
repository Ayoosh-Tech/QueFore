
import mongoose from 'mongoose';

export const QUEUE_LEVELS = ['no_queue', 'short', 'moderate', 'long'];

const reportSchema = new mongoose.Schema({
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true,
    index: true
  },
  queueLevel: {
    type: String,
    enum: QUEUE_LEVELS,
    required: true
  },
  estimatedWaitMinutes: {
    type: Number,
    min: 0,
    max: 480,
    default: null
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  isAnonymous: { type: Boolean, default: true },
  contributorKey: { type: String, required: true, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: null }
});

export default mongoose.model('Report', reportSchema);
