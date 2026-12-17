import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'organizer', 'admin'], default: 'user' },
  phone: { type: String, default: '' },
  profileImage: { type: String, default: '' },
  city: String,
  state: String,
  language: { type: String, enum: ['en', 'ta'], default: 'en' },
  interests: [String],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
