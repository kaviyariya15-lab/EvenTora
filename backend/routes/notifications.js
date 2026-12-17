import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Notification from '../models/Notification.js';
import NotificationPreference from '../models/NotificationPreference.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ notifications, unreadCount });
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: 'Notification not found.' });
  res.json(notification);
});

router.patch('/read-all', requireAuth, async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ updated: true });
});

router.get('/settings', requireAuth, async (req, res) => {
  let preferences = await NotificationPreference.findOne({ user: req.user._id });
  if (!preferences) preferences = await NotificationPreference.create({ user: req.user._id });
  res.json(preferences);
});

router.put('/settings', requireAuth, async (req, res) => {
  const allowed = ['enabled', 'categories', 'radiusKm', 'reminderHours', 'types', 'browserPushEnabled'];
  const update = {};
  for (const key of allowed) if (Object.prototype.hasOwnProperty.call(req.body, key)) update[key] = req.body[key];
  const preferences = await NotificationPreference.findOneAndUpdate(
    { user: req.user._id },
    { $set: update },
    { new: true, upsert: true, runValidators: true }
  );
  res.json(preferences);
});

export default router;
