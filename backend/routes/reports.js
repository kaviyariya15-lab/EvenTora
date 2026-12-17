import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Event from '../models/Event.js';
import Report from '../models/Report.js';

const router = Router();

router.post('/events/:id/report', requireAuth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found.' });
  const { reason, details = '' } = req.body;
  if (!['fake', 'incorrect_location', 'cancelled', 'inappropriate'].includes(reason)) {
    return res.status(400).json({ message: 'Invalid report reason.' });
  }
  try {
    await Report.create({ event: event._id, reporter: req.user._id, reason, details });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'You already reported this event.' });
    throw error;
  }
  res.status(201).json({ reported: true });
});

export default router;
