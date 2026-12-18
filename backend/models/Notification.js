import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true, enum: ['nearby_event', 'event_reminder', 'event_change', 'join_request', 'join_status', 'group_announcement'] },
  title: { type: String, required: true },
  message: { type: String, required: true },
  link: { type: String, default: '' },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'EventGroup' },
  dedupeKey: { type: String, default: '' },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' },
  read: { type: Boolean, default: false, index: true }
}, { timestamps: true });

notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, sparse: true });

export default mongoose.model('Notification', notificationSchema);
