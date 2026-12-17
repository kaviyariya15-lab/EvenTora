import { Router } from 'express';
import Event from '../models/Event.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', async (_req, res) => {
  const [users, events, pending, approved, rejected, organizers] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),
    Event.countDocuments({ verificationStatus: 'pending' }),
    Event.countDocuments({ verificationStatus: 'approved' }),
    Event.countDocuments({ verificationStatus: 'rejected' }),
    User.countDocuments({ role: 'organizer' })
  ]);
  res.json({ users, events, pending, approved, rejected, organizers, reportedEvents: 0 });
});

router.get('/pending-events', async (_req, res) => {
  res.json(await Event.find({ verificationStatus: 'pending' }).sort({ createdAt: -1 }));
});

router.patch('/events/:id/approve', async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, {
    verificationStatus: 'approved',
    verifiedBy: req.user._id,
    verifiedAt: new Date(),
    isActive: true
  }, { new: true });
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  res.json(event);
});

router.patch('/events/:id/reject', async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, {
    verificationStatus: 'rejected', isActive: false
  }, { new: true });
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  res.json(event);
});

export default router;
