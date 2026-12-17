import { Router } from 'express';
import District from '../models/District.js';
import mongoose from 'mongoose';

const router = Router();
const normalizeKey = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');

router.get('/states', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const states = await District.find({ isActive: true }).distinct('state');
  res.json(states.sort((a, b) => a.localeCompare(b)));
});

router.get('/', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const filter = { isActive: true };
  if (req.query.state) filter.normalizedState = normalizeKey(req.query.state);
  const districts = await District.find(filter).sort({ state: 1, name: 1 }).select('name state aliases coordinates');
  res.json(districts);
});

router.get('/:state', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  const districts = await District.find({
    isActive: true,
    normalizedState: normalizeKey(req.params.state)
  }).sort({ name: 1 });
  res.json(districts);
});

export default router;
