import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'organizer', 'admin'], default: 'user' },
  phone: { type: String, default: '' },
  profileImage: { type: String, default: '' },
  city: String,
  district: String,
  state: String,
  language: { type: String, enum: ['en', 'ta'], default: 'en' },
  interests: [String],
  privacy: {
    shareLocationWithGroup: { type: Boolean, default: true }
  },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
