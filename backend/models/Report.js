import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, enum: ['fake', 'incorrect_location', 'cancelled', 'inappropriate'], required: true },
  details: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'reviewed', 'dismissed'], default: 'pending', index: true },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' }
}, { timestamps: true });

reportSchema.index({ event: 1, reporter: 1 }, { unique: true });

export default mongoose.model('Report', reportSchema);
