import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import SavedEvent from '../models/SavedEvent.js';
import EventGroup from '../models/EventGroup.js';
import GroupMembership from '../models/GroupMembership.js';
import Event from '../models/Event.js';

const router = Router();

router.get('/saved-events', requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const saved = await SavedEvent.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('event');
  res.json(saved.map((item) => item.event).filter((event) => event && event.verificationStatus === 'approved' && event.isActive));
});

router.get('/my-groups', requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json({ hosted: [], joined: [], pending: [] });
  const [hosted, memberships] = await Promise.all([
    EventGroup.find({ host: req.user._id }).populate('event').sort({ createdAt: -1 }),
    GroupMembership.find({ user: req.user._id }).populate('group').populate('event').sort({ createdAt: -1 })
  ]);
  const accepted = memberships.filter((item) => item.status === 'accepted');
  const pending = memberships.filter((item) => item.status === 'pending');
  res.json({ hosted, joined: accepted, pending });
});

router.get('/joined-events', requireAuth, async (req, res) => {
  const memberships = await GroupMembership.find({ user: req.user._id, status: 'accepted' }).populate('event');
  res.json(memberships.map((item) => item.event).filter(Boolean));
});

export default router;
