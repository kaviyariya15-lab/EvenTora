import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import Event from '../models/Event.js';
import GroupMembership from '../models/GroupMembership.js';

const router = Router();
router.use(requireAuth, requireRole('organizer', 'admin'));

router.get('/events', async (req, res) => {
  const filter = req.user.role === 'admin' && req.query.organizerId
    ? { organizerId: req.query.organizerId }
    : { organizerId: req.user._id };
  res.json(await Event.find(filter).sort({ createdAt: -1 }).limit(100));
});

router.get('/dashboard', async (req, res) => {
  const filter = req.user.role === 'admin' && req.query.organizerId
    ? { organizerId: req.query.organizerId }
    : { organizerId: req.user._id };
  const [submitted, approved, pending, rejected, eventIds, recentEvents, viewTotals] = await Promise.all([
    Event.countDocuments(filter),
    Event.countDocuments({ ...filter, verificationStatus: 'approved' }),
    Event.countDocuments({ ...filter, verificationStatus: 'pending' }),
    Event.countDocuments({ ...filter, verificationStatus: 'rejected' }),
    Event.find(filter).distinct('_id'),
    Event.find(filter).select('_id title description category location address city district state startDate endDate verificationStatus createdAt viewCount').sort({ updatedAt: -1 }).limit(100),
    Event.aggregate([{ $match: filter }, { $group: { _id: null, total: { $sum: { $ifNull: ['$viewCount', 0] } } } }])
  ]);
  const registrationsByEvent = eventIds.length
    ? await GroupMembership.aggregate([
      { $match: { event: { $in: eventIds }, status: 'accepted' } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ])
    : [];
  const registrationCounts = new Map(registrationsByEvent.map(({ _id, count }) => [_id.toString(), count]));
  const eventActivity = recentEvents.map((event) => ({
    ...event.toObject(),
    registrations: registrationCounts.get(event._id.toString()) || 0
  }));
  const registrations = registrationsByEvent.reduce((total, item) => total + item.count, 0);
  res.json({
    submitted,
    approved,
    pending,
    rejected,
    registrations,
    eventViews: viewTotals[0]?.total || 0,
    organizer: req.user.role === 'admin' ? null : {
      name: req.user.name,
      email: req.user.email,
      city: req.user.city || '',
      state: req.user.state || '',
      profileImage: req.user.profileImage || ''
    },
    recentEvents: eventActivity
  });
});

export default router;
