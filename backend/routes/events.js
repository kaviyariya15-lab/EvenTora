import { Router } from 'express';
import Event from '../models/Event.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import mongoose from 'mongoose';
import SavedEvent from '../models/SavedEvent.js';
import GroupMembership from '../models/GroupMembership.js';

const router = Router();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const indiaDateRange = (date) => {
  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
};
const todayInIndia = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

router.post('/assistant', async (req, res) => {
  const question = String(req.body.question || '').trim();
  if (!question) return res.status(400).json({ message: 'Enter a question about events.' });
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Event search is unavailable while the database is disconnected.' });

  const normalized = question.toLowerCase();
  const filter = { verificationStatus: 'approved', isActive: true, endDate: { $gte: new Date() } };
  const cityNames = ['Chennai', 'Coimbatore', 'Bengaluru', 'Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Kolkata', 'Pune', 'Madurai', 'Salem', 'Trichy'];
  const matchedCity = cityNames.find((city) => normalized.includes(city.toLowerCase()));
  const states = ['Tamil Nadu', 'Karnataka', 'Maharashtra', 'Delhi', 'Telangana', 'West Bengal', 'Kerala', 'Andhra Pradesh', 'Gujarat', 'Rajasthan', 'Uttar Pradesh', 'Madhya Pradesh', 'Punjab', 'Odisha', 'Bihar', 'Assam'];
  const matchedState = states.find((state) => normalized.includes(state.toLowerCase()));
  if (matchedCity) filter.city = new RegExp(`^${escapeRegex(matchedCity === 'Bangalore' ? 'Bengaluru' : matchedCity)}$`, 'i');
  if (matchedState) filter.state = new RegExp(`^${escapeRegex(matchedState)}$`, 'i');
  if (normalized.includes('free')) filter.isFree = true;

  const categoryTerms = [
    ['Medical Camps', ['medical camp', 'medical camps', 'health camp']],
    ['Blood Donation', ['blood donation', 'blood drive']],
    ['Government Awareness', ['government', 'awareness', 'public service']],
    ['Job Fairs', ['job fair', 'career fair', 'jobs']],
    ['Workshops', ['workshop', 'workshops']],
    ['Hackathons', ['hackathon', 'hackathons']],
    ['Technology', ['technology', 'tech', 'robotics', 'artificial intelligence']],
    ['Education', ['education', 'learning', 'student']],
    ['Health', ['health', 'wellness']],
    ['Sports', ['sports', 'sport']],
    ['Music', ['music', 'concert']],
    ['Cultural Events', ['cultural', 'culture']],
    ['Festivals', ['festival', 'festivals']],
    ['Charity', ['charity']],
    ['Volunteering', ['volunteer', 'volunteering']],
    ['Environment', ['environment', 'cleanup', 'tree planting']],
    ['Community Activities', ['community', 'community activities']],
    ['Exhibitions', ['exhibition', 'exhibitions']],
    ['Yoga and Fitness', ['yoga', 'fitness']]
  ];
  const matchedCategory = categoryTerms.find(([, terms]) => terms.some((term) => normalized.includes(term)));
  if (matchedCategory) {
    filter.$or = [
      { category: new RegExp(escapeRegex(matchedCategory[0]), 'i') },
      { subcategory: new RegExp(escapeRegex(matchedCategory[0]), 'i') },
      { title: new RegExp(matchedCategory[1].map(escapeRegex).join('|'), 'i') },
      { description: new RegExp(matchedCategory[1].map(escapeRegex).join('|'), 'i') }
    ];
  }
  if (/\btoday\b/.test(normalized)) {
    const { start, end } = indiaDateRange(todayInIndia());
    filter.startDate = { $lt: end };
    filter.endDate = { $gte: start };
  } else {
    filter.startDate = { $gte: new Date() };
  }
  if (!matchedCity && !matchedState && !matchedCategory && !normalized.includes('free') && !/\btoday\b/.test(normalized)) {
    filter.$or = [
      { title: new RegExp(escapeRegex(question), 'i') },
      { description: new RegExp(escapeRegex(question), 'i') },
      { category: new RegExp(escapeRegex(question), 'i') }
    ];
  }

  const events = await Event.find(filter).sort({ startDate: 1 }).limit(8).populate('organizerId', 'name profileImage');
  res.json({
    answer: events.length
      ? `I found ${events.length} matching event${events.length === 1 ? '' : 's'} in Eventora's approved event database.`
      : 'I could not find matching upcoming events in Eventora’s approved event database. Try a city, category, or “free” filter.',
    events
  });
});

router.get('/', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json({ events: [], total: 0, page: 1, pages: 0 });
    const { page = 1, limit = 12, category, city, state, district, free, food, search, date, paid } = req.query;
    const filter = { verificationStatus: 'approved', isActive: true, endDate: { $gte: new Date() } };
    if (category) filter.category = category;
    if (city) filter.city = new RegExp(`^${escapeRegex(String(city))}$`, 'i');
    if (state) filter.state = new RegExp(`^${escapeRegex(String(state))}$`, 'i');
    if (district) filter.district = new RegExp(`^${escapeRegex(String(district))}$`, 'i');
    if (free === 'true') filter.isFree = true;
    if (paid === 'true') filter.isFree = false;
    if (food === 'true') filter.hasFood = true;
    if (search) filter.$text = { $search: search };
    if (date) {
      const { start: selectedDate, end: endOfDate } = indiaDateRange(String(date));
      if (Number.isNaN(selectedDate.getTime())) return res.status(400).json({ message: 'Date must use YYYY-MM-DD format.' });
      filter.startDate = { $lt: endOfDate };
      filter.endDate = { $gte: selectedDate };
    }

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
  const { start, end } = indiaDateRange(todayInIndia());
  const events = await Event.find({
    verificationStatus: 'approved', isActive: true,
    startDate: { $lt: end }, endDate: { $gte: start }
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

router.get('/trending', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Event discovery is unavailable while the database is disconnected.' });
  const events = await Event.aggregate([
    { $match: { verificationStatus: 'approved', isActive: true, endDate: { $gte: new Date() } } },
    { $lookup: { from: SavedEvent.collection.name, localField: '_id', foreignField: 'event', as: 'saves' } },
    { $lookup: { from: GroupMembership.collection.name, localField: '_id', foreignField: 'event', as: 'memberships' } },
    { $addFields: { engagement: { $add: [{ $size: '$saves' }, { $size: '$memberships' }, { $ifNull: ['$viewCount', 0] }] } } },
    { $sort: { engagement: -1, startDate: 1 } },
    { $limit: 6 },
    { $project: { saves: 0, memberships: 0, engagement: 0 } }
  ]);
  res.json(events);
});

router.get('/recent', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Event discovery is unavailable while the database is disconnected.' });
  const events = await Event.find({
    verificationStatus: 'approved',
    isActive: true,
    endDate: { $gte: new Date() }
  }).sort({ createdAt: -1 }).limit(6);
  res.json(events);
});

router.get('/community', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Event discovery is unavailable while the database is disconnected.' });
  const events = await Event.find({
    verificationStatus: 'approved',
    isActive: true,
    endDate: { $gte: new Date() },
    $or: [
      { category: /^(community activities|community|charity|volunteering|environment)$/i },
      { subcategory: /charity|volunteer|environment/i }
    ]
  }).sort({ startDate: 1 }).limit(6);
  res.json(events);
});

router.get('/recommended', requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Recommendations are unavailable while the database is disconnected.' });
  const filter = { verificationStatus: 'approved', isActive: true, endDate: { $gte: new Date() } };
  const preferences = [];
  if (req.user.city) preferences.push({ city: new RegExp(`^${escapeRegex(req.user.city)}$`, 'i') });
  if (req.user.interests?.length) {
    const interestPattern = req.user.interests.map(escapeRegex).join('|');
    preferences.push({ category: new RegExp(interestPattern, 'i') }, { subcategory: new RegExp(interestPattern, 'i') });
  }
  if (preferences.length) filter.$or = preferences;
  const events = await Event.find(filter).sort({ startDate: 1 }).limit(6);
  res.json(events);
});

router.get('/:id', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is not configured.' });
  const event = await Event.findOne({
    _id: req.params.id, verificationStatus: 'approved', isActive: true
  }).populate('organizerId', 'name profileImage phone');
  if (!event) return res.status(404).json({ message: 'Event not found or not approved.' });
  await Event.updateOne({ _id: event._id }, { $inc: { viewCount: 1 } });
  event.viewCount = (event.viewCount || 0) + 1;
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
