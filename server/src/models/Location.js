
import mongoose from 'mongoose';

export const CATEGORY_LIST = ['bank', 'fuel', 'pharmacy', 'hospital'];

const locationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, enum: CATEGORY_LIST, required: true, index: true },
  area: { type: String, trim: true, maxlength: 120, default: '' },
  address: { type: String, trim: true, maxlength: 240, default: '' },
  city: { type: String, default: 'Kano' },
  state: { type: String, default: 'Kano State' },
  lat: { type: Number, required: true, min: -90, max: 90 },
  lng: { type: Number, required: true, min: -180, max: 180 },

  isDemo: { type: Boolean, default: false, index: true },
  isVerified: { type: Boolean, default: false, index: true },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  createdAt: { type: Date, default: Date.now },

  // Soft deletion
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
});

export default mongoose.model('Location', locationSchema);
