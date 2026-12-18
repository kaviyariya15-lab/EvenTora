import { Router } from 'express';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import EventGroup from '../models/EventGroup.js';
import Report from '../models/Report.js';
import Notification from '../models/Notification.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', async (_req, res) => {
  const [users, events, pending, approved, rejected, organizers, categories, groups, reports, openReports, notifications, recentEvents, viewTotals] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),
    Event.countDocuments({ verificationStatus: 'pending' }),
    Event.countDocuments({ verificationStatus: 'approved' }),
    Event.countDocuments({ verificationStatus: 'rejected' }),
    User.countDocuments({ role: 'organizer' }),
    Category.countDocuments({ isActive: true }),
    EventGroup.countDocuments(),
    Report.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
    Notification.countDocuments(),
    Event.find().select('_id title verificationStatus createdAt viewCount').sort({ createdAt: -1 }).limit(8),
    Event.aggregate([{ $group: { _id: null, total: { $sum: { $ifNull: ['$viewCount', 0] } } } }])
  ]);
  res.json({ users, events, pending, approved, rejected, organizers, categories, groups, reports, openReports, notifications, recentEvents, eventViews: viewTotals[0]?.total || 0 });
});

router.get('/pending-events', async (_req, res) => {
  res.json(await Event.find({ verificationStatus: 'pending' }).sort({ createdAt: -1 }));
});

router.get('/events', async (req, res) => {
  const { status, sort } = req.query;
  const validStatuses = ['pending', 'approved', 'rejected'];
  if (status && status !== 'all' && !validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid event status filter.' });
  }
  const filter = validStatuses.includes(status) ? { verificationStatus: status } : {};
  const sortOrder = sort === 'views' ? { viewCount: -1, createdAt: -1 } : { createdAt: -1 };
  res.json(await Event.find(filter)
    .populate('organizerId', 'name email')
    .sort(sortOrder)
    .limit(100));
});

router.get('/events/:id', async (req, res) => {
  const event = await Event.findById(req.params.id).populate('organizerId', 'name email profileImage phone city state');
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  res.json(event);
});

router.get('/users', async (_req, res) => {
  const users = await User.find().select('name email role city state isActive createdAt').sort({ createdAt: -1 }).limit(100);
  res.json(users);
});

router.get('/categories', async (_req, res) => {
  res.json(await Category.find().sort({ name: 1 }));
});

router.post('/categories', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const slug = String(req.body.slug || name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name || !slug) return res.status(400).json({ message: 'Category name is required.' });
  try {
    const category = await Category.create({ name, slug, icon: req.body.icon || 'calendar' });
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'A category with this name or slug already exists.' });
    throw error;
  }
});

router.patch('/categories/:id', async (req, res) => {
  const update = {};
  if (typeof req.body.name === 'string') update.name = req.body.name.trim();
  if (typeof req.body.isActive === 'boolean') update.isActive = req.body.isActive;
  const category = await Category.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!category) return res.status(404).json({ message: 'Category not found.' });
  res.json(category);
});

router.get('/reports', async (_req, res) => {
  res.json(await Report.find().populate('event', 'title city state').populate('reporter', 'name email').sort({ createdAt: -1 }).limit(100));
});

router.patch('/reports/:id', async (req, res) => {
  if (!['reviewed', 'dismissed'].includes(req.body.status)) {
    return res.status(400).json({ message: 'Report status must be reviewed or dismissed.' });
  }
  const report = await Report.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!report) return res.status(404).json({ message: 'Report not found.' });
  res.json(report);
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
