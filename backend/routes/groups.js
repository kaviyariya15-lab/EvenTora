import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Event from '../models/Event.js';
import EventGroup from '../models/EventGroup.js';
import GroupMembership from '../models/GroupMembership.js';
import Notification from '../models/Notification.js';

const router = Router();

router.get('/', async (_req, res) => {
  const groups = await EventGroup.find({ status: 'open' })
    .populate('event', 'title category city state startDate images isActive verificationStatus')
    .populate('host', 'name profileImage')
    .sort({ createdAt: -1 })
    .limit(100);
  const availableGroups = groups.filter((group) => group.event?.isActive && group.event.verificationStatus === 'approved');
  const result = await Promise.all(availableGroups.map(async (group) => {
    const participantCount = await GroupMembership.countDocuments({ group: group._id, status: 'accepted' });
    return { ...group.toObject(), participantCount, remainingSeats: Math.max(0, group.participantLimit - participantCount) };
  }));
  res.json(result);
});

router.post('/', requireAuth, async (req, res) => {
  const { eventId, title, description = '', participantLimit, meetingInstructions = '' } = req.body;
  if (!eventId || !title?.trim() || !participantLimit) return res.status(400).json({ message: 'Event, title and participant limit are required.' });
  if (participantLimit < 2 || participantLimit > 100) return res.status(400).json({ message: 'Participant limit must be between 2 and 100.' });
  const event = await Event.findOne({ _id: eventId, verificationStatus: 'approved', isActive: true });
  if (!event) return res.status(404).json({ message: 'Event not found or not approved.' });
  if (event.endDate < new Date()) return res.status(400).json({ message: 'Cannot create a group for an ended event.' });
  const group = await EventGroup.create({ event: event._id, host: req.user._id, title: title.trim(), description, participantLimit, meetingInstructions });
  await GroupMembership.create({ group: group._id, event: event._id, user: req.user._id, status: 'accepted' });
  res.status(201).json(group);
});

router.get('/event/:eventId', async (req, res) => {
  const groups = await EventGroup.find({ event: req.params.eventId }).populate('host', 'name profileImage').sort({ createdAt: -1 });
  const result = [];
  for (const group of groups) {
    const acceptedCount = await GroupMembership.countDocuments({ group: group._id, status: 'accepted' });
    const remainingSeats = Math.max(0, group.participantLimit - acceptedCount);
    result.push({ ...group.toObject(), participantCount: acceptedCount, remainingSeats });
  }
  res.json(result);
});

router.get('/:groupId', async (req, res) => {
  const group = await EventGroup.findById(req.params.groupId)
    .populate('event', 'title category city state startDate images isActive verificationStatus')
    .populate('host', 'name profileImage city state privacy');
  if (!group || !group.event?.isActive || group.event.verificationStatus !== 'approved') {
    return res.status(404).json({ message: 'Group not found.' });
  }
  const [members, participantCount] = await Promise.all([
    GroupMembership.find({ group: group._id, status: 'accepted' }).populate('user', 'name profileImage city state privacy'),
    GroupMembership.countDocuments({ group: group._id, status: 'accepted' })
  ]);
  res.json({ ...group.toObject(), members, participantCount, remainingSeats: Math.max(0, group.participantLimit - participantCount) });
});

router.get('/:groupId/members', requireAuth, async (req, res) => {
  const group = await EventGroup.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.host.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the host can view requests.' });
  const members = await GroupMembership.find({ group: group._id }).populate('user', 'name profileImage').sort({ createdAt: -1 });
  res.json(members);
});

router.get('/:groupId/membership', requireAuth, async (req, res) => {
  const membership = await GroupMembership.findOne({ group: req.params.groupId, user: req.user._id }).select('status');
  res.json({ status: membership?.status || null });
});

router.patch('/:groupId/status', requireAuth, async (req, res) => {
  const group = await EventGroup.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.host.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the host can change group status.' });
  if (!['open', 'closed', 'cancelled'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid group status.' });
  group.status = req.body.status;
  await group.save();
  res.json(group);
});

router.post('/:groupId/join', requireAuth, async (req, res) => {
  const group = await EventGroup.findById(req.params.groupId).populate('event');
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.status !== 'open') return res.status(400).json({ message: 'This group is not open.' });
  if (!group.event || !group.event.isActive || group.event.verificationStatus !== 'approved') return res.status(400).json({ message: 'The event is not available.' });
  if (group.event.endDate < new Date()) return res.status(400).json({ message: 'Cannot join a group for an ended event.' });
  const acceptedCount = await GroupMembership.countDocuments({ group: group._id, status: 'accepted' });
  if (acceptedCount >= group.participantLimit) return res.status(400).json({ message: 'This group is full.' });
  const existing = await GroupMembership.findOne({ group: group._id, user: req.user._id });
  if (existing) return res.status(409).json({ message: 'A membership request already exists.' });
  const membership = await GroupMembership.create({ group: group._id, event: group.event._id, user: req.user._id, status: 'pending' });
  await Notification.updateOne(
    { user: group.host, dedupeKey: `join-request:${group._id}:${req.user._id}` },
    { $setOnInsert: { user: group.host, type: 'join_request', title: 'New join request', message: `${req.user.name} requested to join ${group.title}.`, link: `/groups?event=${group.event._id}`, group: group._id, event: group.event._id, dedupeKey: `join-request:${group._id}:${req.user._id}` } },
    { upsert: true }
  );
  res.status(201).json(membership);
});

router.patch('/:groupId/requests/:userId', requireAuth, async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be accepted or rejected.' });
  const group = await EventGroup.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.host.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the group host can manage requests.' });
  const membership = await GroupMembership.findOne({ group: group._id, user: req.params.userId });
  if (!membership) return res.status(404).json({ message: 'Membership request not found.' });
  if (status === 'accepted') {
    const acceptedCount = await GroupMembership.countDocuments({ group: group._id, status: 'accepted' });
    if (acceptedCount >= group.participantLimit) return res.status(400).json({ message: 'This group is full.' });
  }
  membership.status = status;
  await membership.save();
  await Notification.updateOne(
    { user: membership.user, dedupeKey: `join-status:${group._id}:${membership.user}:${status}` },
    { $setOnInsert: { user: membership.user, type: 'join_status', title: status === 'accepted' ? 'Join request accepted' : 'Join request rejected', message: `Your request to join ${group.title} was ${status}.`, link: `/groups?event=${group.event}`, group: group._id, event: group.event, dedupeKey: `join-status:${group._id}:${membership.user}:${status}` } },
    { upsert: true }
  );
  res.json(membership);
});

router.delete('/:groupId/leave', requireAuth, async (req, res) => {
  const group = await EventGroup.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.host.toString() === req.user._id.toString()) return res.status(400).json({ message: 'The host cannot leave their own group.' });
  const membership = await GroupMembership.findOneAndDelete({ group: group._id, user: req.user._id });
  if (!membership) return res.status(404).json({ message: 'You are not a member of this group.' });
  res.json({ left: true });
});

router.post('/:groupId/announcements', requireAuth, async (req, res) => {
  const text = req.body.text?.trim();
  if (!text) return res.status(400).json({ message: 'Announcement text is required.' });
  const group = await EventGroup.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (group.host.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the host can announce updates.' });
  group.announcements.push({ text, host: req.user._id });
  await group.save();
  res.status(201).json(group);
});

export default router;
