import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import eventRoutes from './routes/events.js';
import categoryRoutes from './routes/categories.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import districtRoutes from './routes/districts.js';
import usersRoutes from './routes/users.js';
import groupsRoutes from './routes/groups.js';
import notificationsRoutes from './routes/notifications.js';
import reportsRoutes from './routes/reports.js';
import organizerRoutes from './routes/organizer.js';
import { startReminderJob } from './jobs/reminders.js';

dotenv.config();
const databaseConnected = await connectDB();

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true }));

app.get('/api/health', (_req, res) => res.json({
  status: 'ok',
  service: 'Eventora API',
  database: databaseConnected ? 'connected' : 'not-configured'
}));
app.use('/api/events', eventRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/organizer', organizerRoutes);
app.use('/api/districts', districtRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api', reportsRoutes);
startReminderJob();

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Server error' });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Eventora API listening on port ${port}`));
