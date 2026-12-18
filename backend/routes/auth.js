import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signToken, setAuthCookie } from '../middleware/auth.js';
import mongoose from 'mongoose';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is not configured.' });
    const { name, email, password, role = 'user', city, district, state } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    if (!['user', 'organizer'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
    if (await User.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(409).json({ message: 'An account already exists with this email.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), passwordHash, role, city, district, state });
    const token = signToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, role: user.role, city: user.city, district: user.district, state: user.state } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is not configured.' });
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'This account is disabled.' });
    const token = signToken(user);
    setAuthCookie(res, token);
    res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role, city: user.city, district: user.district, state: user.state } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: {
    id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role,
    phone: req.user.phone || '', profileImage: req.user.profileImage || '',
    city: req.user.city || '', district: req.user.district || '', state: req.user.state || '',
    language: req.user.language || 'en', interests: req.user.interests || [],
    privacy: { shareLocationWithGroup: req.user.privacy?.shareLocationWithGroup !== false }
  } });
});

router.patch('/profile', requireAuth, async (req, res) => {
  const allowed = ['name', 'phone', 'profileImage', 'city', 'district', 'state', 'language', 'interests', 'privacy'];
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(req.body, key)) req.user[key] = req.body[key];
  }
  if (req.user.name?.trim().length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters.' });
  if (req.user.language && !['en', 'ta'].includes(req.user.language)) return res.status(400).json({ message: 'Unsupported language.' });
  if (req.user.privacy && typeof req.user.privacy.shareLocationWithGroup !== 'boolean') return res.status(400).json({ message: 'Invalid group location privacy setting.' });
  await req.user.save();
  res.json({ user: {
    id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role,
    phone: req.user.phone || '', profileImage: req.user.profileImage || '',
    city: req.user.city || '', district: req.user.district || '', state: req.user.state || '',
    language: req.user.language || 'en', interests: req.user.interests || [],
    privacy: { shareLocationWithGroup: req.user.privacy?.shareLocationWithGroup !== false }
  } });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(process.env.COOKIE_NAME || 'eventora_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
  });
  res.json({ message: 'Logged out.' });
});

export default router;
