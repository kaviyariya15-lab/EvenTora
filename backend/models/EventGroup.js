import mongoose from 'mongoose';

const eventGroupSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  sourceKey: { type: String, default: '' },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' },
  description: { type: String, default: '' },
  participantLimit: { type: Number, required: true, min: 2, max: 100 },
  meetingInstructions: { type: String, default: '' },
  status: { type: String, enum: ['open', 'closed', 'cancelled'], default: 'open', index: true },
  announcements: [{ text: String, createdAt: { type: Date, default: Date.now }, host: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }]
}, { timestamps: true });

eventGroupSchema.index({ event: 1, host: 1 });

export default mongoose.model('EventGroup', eventGroupSchema);
