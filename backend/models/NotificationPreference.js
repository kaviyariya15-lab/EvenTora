import mongoose from 'mongoose';

const notificationPreferenceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  enabled: { type: Boolean, default: true },
  categories: [String],
  radiusKm: { type: Number, default: 25, min: 1, max: 500 },
  reminderHours: { type: Number, default: 24, enum: [1, 6, 24, 48, 72] },
  types: [{ type: String, enum: ['nearby_event', 'event_reminder', 'event_change', 'join_request', 'join_status', 'group_announcement'] }],
  browserPushEnabled: { type: Boolean, default: false },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' }
}, { timestamps: true });

export default mongoose.model('NotificationPreference', notificationPreferenceSchema);
