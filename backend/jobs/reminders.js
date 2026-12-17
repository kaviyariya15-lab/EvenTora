import cron from 'node-cron';
import Event from '../models/Event.js';
import Notification from '../models/Notification.js';
import NotificationPreference from '../models/NotificationPreference.js';
import GroupMembership from '../models/GroupMembership.js';

export function startReminderJob() {
  cron.schedule('*/30 * * * *', async () => {
    try {
      const memberships = await GroupMembership.find({ status: 'accepted' }).populate('event').populate('user');
      for (const membership of memberships) {
        if (!membership.event || !membership.event.isActive || membership.event.verificationStatus !== 'approved') continue;
        const preferences = await NotificationPreference.findOne({ user: membership.user._id });
        if (preferences && !preferences.enabled) continue;
        const hours = preferences?.reminderHours || 24;
        const now = Date.now();
        const start = new Date(membership.event.startDate).getTime();
        const before = hours * 60 * 60 * 1000;
        if (start > now && start - now <= before) {
          await Notification.updateOne(
            { user: membership.user._id, dedupeKey: `event-reminder:${membership.event._id}:${hours}` },
            { $setOnInsert: {
              user: membership.user._id,
              type: 'event_reminder',
              title: 'Upcoming event reminder',
              message: `${membership.event.title} starts soon.`,
              link: `/events/${membership.event._id}`,
              event: membership.event._id,
              dedupeKey: `event-reminder:${membership.event._id}:${hours}`
            } },
            { upsert: true }
          );
        }
      }
    } catch (error) {
      console.error('Event reminder job failed:', error.message);
    }
  });
}
