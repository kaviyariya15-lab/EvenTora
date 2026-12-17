import { Router } from 'express';
import Event from '../models/Event.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import mongoose from 'mongoose';
import SavedEvent from '../models/SavedEvent.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json({ events: [], total: 0, page: 1, pages: 0 });
    const { page = 1, limit = 12, category, city, state, district, free, food, search } = req.query;
    const filter = { verificationStatus: 'approved', isActive: true, endDate: { $gte: new Date() } };
    if (category) filter.category = category;
    if (city) filter.city = new RegExp(`^${city}$`, 'i');
    if (state) filter.state = new RegExp(`^${state}$`, 'i');
    if (district) filter.district = new RegExp(`^${district}$`, 'i');
    if (free === 'true') filter.isFree = true;
    if (food === 'true') filter.hasFood = true;
    if (search) filter.$text = { $search: search };

    const [events, total] = await Promise.all([
      Event.find(filter).sort({ startDate: 1 }).skip((Number(page) - 1) * Number(limit)).limit(Number(limit)),
      Event.countDocuments(filter)
    ]);
    res.json({ events, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/nearby', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);
    const { lng, lat, distance = 10 } = req.query;
    if (!lng || !lat) return res.status(400).json({ message: 'Longitude and latitude are required.' });
    const longitude = Number(lng);
    const latitude = Number(lat);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
      return res.status(400).json({ message: 'Invalid coordinates.' });
    }
    const events = await Event.find({
      verificationStatus: 'approved',
      isActive: true,
      endDate: { $gte: new Date() },
      coordinates: {
        $near: {
          $geometry: { type: 'Point', coordinates: [longitude, latitude] },
          $maxDistance: Number(distance) * 1000
        }
      }
    }).limit(100);
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/today', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const today = new Date();
  const end = new Date(today);
  end.setHours(23, 59, 59, 999);
  today.setHours(0, 0, 0, 0);
  const events = await Event.find({
    verificationStatus: 'approved', isActive: true,
    startDate: { $lte: end }, endDate: { $gte: today }
  }).sort({ startDate: 1 }).limit(20);
  res.json(events);
});

router.get('/upcoming', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const events = await Event.find({
    verificationStatus: 'approved', isActive: true,
    startDate: { $gte: new Date() }
  }).sort({ startDate: 1 }).limit(20);
  res.json(events);
});

router.get('/free-food', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const events = await Event.find({
    verificationStatus: 'approved', isActive: true,
    hasFood: true, endDate: { $gte: new Date() }
  }).sort({ startDate: 1 }).limit(20);
  res.json(events);
});

router.get('/:id', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is not configured.' });
  const event = await Event.findOne({
    _id: req.params.id, verificationStatus: 'approved', isActive: true
  }).populate('organizerId', 'name profileImage phone');
  if (!event) return res.status(404).json({ message: 'Event not found or not approved.' });
  res.json(event);
});

router.post('/:id/save', requireAuth, async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, verificationStatus: 'approved', isActive: true });
  if (!event) return res.status(404).json({ message: 'Event not found or not approved.' });
  await SavedEvent.updateOne({ user: req.user._id, event: event._id }, { $setOnInsert: { user: req.user._id, event: event._id } }, { upsert: true });
  res.status(201).json({ saved: true });
});

router.delete('/:id/save', requireAuth, async (req, res) => {
  await SavedEvent.deleteOne({ user: req.user._id, event: req.params.id });
  res.json({ saved: false });
});

router.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is not configured.' });
    const required = ['title', 'description', 'category', 'location', 'city', 'state', 'startDate', 'endDate'];
    const missing = required.filter((field) => req.body[field] === undefined || req.body[field] === '');
    if (missing.length) return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
    if (new Date(req.body.endDate) < new Date(req.body.startDate)) {
      return res.status(400).json({ message: 'End date cannot be before start date.' });
    }
    if (typeof req.body.isFree !== 'boolean') {
      return res.status(400).json({ message: 'Free or paid status is required.' });
    }
    const longitude = req.body.coordinates?.[0];
    const latitude = req.body.coordinates?.[1];
    if (!Number.isFinite(Number(longitude)) || !Number.isFinite(Number(latitude))) {
      return res.status(400).json({ message: 'Valid longitude and latitude are required.' });
    }
    const event = await Event.create({
      ...req.body,
      coordinates: { type: 'Point', coordinates: [Number(longitude), Number(latitude)] },
      organizerId: req.user._id,
      verificationStatus: 'pending',
      isActive: true
    });
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  if (req.user.role !== 'admin' && event.organizerId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You cannot manage this event.' });
  }
  Object.assign(event, req.body, { verificationStatus: 'pending' });
  await event.save();
  res.json(event);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  if (req.user.role !== 'admin' && event.organizerId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You cannot manage this event.' });
  }
  event.isActive = false;
  await event.save();
  res.json({ message: 'Event cancelled and removed from public discovery.' });
});

export default router;
