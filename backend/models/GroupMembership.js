import mongoose from 'mongoose';

const groupMembershipSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'EventGroup', required: true, index: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'blocked'], default: 'pending', index: true },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' }
}, { timestamps: true });

groupMembershipSchema.index({ group: 1, user: 1 }, { unique: true });
groupMembershipSchema.index({ event: 1, user: 1 });

export default mongoose.model('GroupMembership', groupMembershipSchema);
