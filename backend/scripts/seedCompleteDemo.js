import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import District from '../models/District.js';
import Event from '../models/Event.js';
import EventGroup from '../models/EventGroup.js';
import GroupMembership from '../models/GroupMembership.js';
import Notification from '../models/Notification.js';
import NotificationPreference from '../models/NotificationPreference.js';
import Report from '../models/Report.js';
import SavedEvent from '../models/SavedEvent.js';
import User from '../models/User.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(scriptDir, '..', '.env') });

if (process.env.NODE_ENV === 'production') {
  throw new Error('Demo seeding is disabled in production.');
}
if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required.');
}

const categories = [
  ['Technology', 'Innovation meetup', 'Digital technology and responsible AI demonstrations', false],
  ['Education', 'Learning day', 'Learning resources, study skills, and practical career guidance', true],
  ['Health', 'Wellness session', 'Preventive health information and community wellness support', true],
  ['Medical Camps', 'Community screening camp', 'A demo medical camp with basic screening and health education', true],
  ['Blood Donation', 'Voluntary donation camp', 'A demo blood donation awareness and donor registration camp', true],
  ['Government Awareness', 'Citizen services clinic', 'A demo information session about public services and civic resources', true],
  ['Job Fairs', 'Local careers fair', 'A demo job fair connecting visitors with employers and career resources', true],
  ['Workshops', 'Hands-on workshop', 'A practical workshop with guided activities for local learners', false],
  ['Hackathons', 'Civic technology hackathon', 'A collaborative hackathon exploring accessible community technology', false],
  ['Sports', 'Community sports day', 'A welcoming sports event with activities for different experience levels', true],
  ['Music', 'Live music evening', 'A demo live music showcase featuring local performers', false],
  ['Cultural Events', 'Culture and arts gathering', 'A community gathering celebrating local arts and cultural traditions', true],
  ['Festivals', 'Neighbourhood festival', 'A demo festival with community performances and family activities', true],
  ['Charity', 'Community giving drive', 'A demo charity event supporting local community-led initiatives', true],
  ['Volunteering', 'Volunteer orientation', 'Meet local volunteer groups and learn about upcoming service opportunities', true],
  ['Environment', 'Green neighbourhood action', 'A demo environmental awareness and neighbourhood restoration activity', true],
  ['Community Activities', 'Community connection day', 'A friendly public activity for neighbours to connect and share ideas', true],
  ['Exhibitions', 'Creative work exhibition', 'A demo exhibition featuring community art, craft, and learning displays', false],
  ['Yoga and Fitness', 'Yoga and fitness morning', 'A guided, inclusive session focused on movement, breathing, and wellbeing', true]
];

const cities = [
  { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', coordinates: [80.2707, 13.0827], venue: 'Chennai Community Centre', pincode: '600001' },
  { city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', coordinates: [76.9558, 11.0168], venue: 'Coimbatore Public Hall', pincode: '641001' },
  { city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', coordinates: [77.5946, 12.9716], venue: 'Bengaluru Civic Auditorium', pincode: '560001' }
];

const images = {
  Technology: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=85',
  Education: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=85',
  Health: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
  'Medical Camps': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
  'Blood Donation': 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=900&q=85',
  'Government Awareness': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=900&q=85',
  'Job Fairs': 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=85',
  Workshops: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=85',
  Hackathons: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=85',
  Sports: 'https://images.unsplash.com/photo-1530137073520-4ea6a11f6f4e?auto=format&fit=crop&w=900&q=85',
  Music: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  'Cultural Events': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  Festivals: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  Charity: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=85',
  Volunteering: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=85',
  Environment: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=85',
  'Community Activities': 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=85',
  Exhibitions: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=900&q=85',
  'Yoga and Fitness': 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=85'
};

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const demoUser = async ({ name, email, role, city, district, state }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.sourceType !== 'demo') throw new Error(`Refusing to reuse non-demo account ${email}.`);
    await User.updateOne(
      { _id: existing._id, sourceType: 'demo' },
      { $set: { name, role, city, district, state, isActive: false } }
    );
    return User.findById(existing._id);
  }
  return User.create({
    name,
    email,
    role,
    city,
    district,
    state,
    sourceType: 'demo',
    isActive: false,
    passwordHash: crypto.randomBytes(48).toString('hex')
  });
};

await mongoose.connect(process.env.MONGODB_URI);
if (mongoose.connection.name !== 'eventora') {
  await mongoose.disconnect();
  throw new Error(`Refusing to seed database "${mongoose.connection.name || 'unknown'}"; expected "eventora".`);
}

try {
  const organizers = await Promise.all(cities.map((city, index) => demoUser({
    name: `${city.city} Demo Organizer`,
    email: index === 0 ? 'demo-organizer@eventora.invalid' : `demo-organizer-${slug(city.city)}@eventora.invalid`,
    role: 'organizer',
    city: city.city,
    district: city.district,
    state: city.state
  })));
  const attendees = await Promise.all(cities.map((city, index) => demoUser({
    name: `${['Ananya', 'Meera', 'Arun'][index]} Demo Attendee`,
    email: index === 0 ? 'demo-attendee@eventora.invalid' : `demo-attendee-${slug(city.city)}@eventora.invalid`,
    role: 'user',
    city: city.city,
    district: city.district,
    state: city.state
  })));
  const volunteers = await Promise.all(cities.map((city, index) => demoUser({
    name: `${['Kavin', 'Divya', 'Rahul'][index]} Demo Volunteer`,
    email: index === 1 ? 'demo-volunteer@eventora.invalid' : `demo-volunteer-${slug(city.city)}@eventora.invalid`,
    role: 'user',
    city: city.city,
    district: city.district,
    state: city.state
  })));
  const users = [...organizers, ...attendees, ...volunteers];

  for (const [name] of categories) {
    const categorySlug = slug(name);
    const existing = await Category.findOne({ $or: [{ name }, { slug: categorySlug }] });
    if (!existing) await Category.create({ name, slug: categorySlug, sourceType: 'demo' });
  }

  for (const city of cities) {
    const normalizedName = slug(city.district).replace(/-/g, '');
    const normalizedState = slug(city.state).replace(/-/g, '');
    const existing = await District.findOne({ normalizedState, normalizedName });
    if (!existing) {
      await District.create({
        name: city.district,
        normalizedName,
        state: city.state,
        normalizedState,
        coordinates: { type: 'Point', coordinates: city.coordinates },
        source: 'Eventora demo city locations',
        sourceYear: String(new Date().getUTCFullYear()),
        sourceType: 'demo',
        aliases: [city.district]
      });
    }
  }

  const events = [];
  for (let categoryIndex = 0; categoryIndex < categories.length; categoryIndex += 1) {
    const [category, subcategory, description, isFree] = categories[categoryIndex];
    for (let cityIndex = 0; cityIndex < cities.length; cityIndex += 1) {
      const city = cities[cityIndex];
      const organizer = organizers[cityIndex];
      const key = `${slug(category)}-${slug(city.city)}`;
      const startDate = new Date();
      startDate.setUTCDate(startDate.getUTCDate() + 8 + categoryIndex * 2 + cityIndex * 3);
      startDate.setUTCHours(3, 30, 0, 0);
      const endDate = new Date(startDate);
      endDate.setUTCHours(7, 30, 0, 0);
      const image = images[category];
      const sourceUrl = `demo://eventora/complete/${key}`;
      const event = await Event.findOneAndUpdate(
        { sourceType: 'demo', sourceUrl },
        { $set: {
          title: `${city.city} ${category} ${subcategory}`,
          description: `${description}. This is a clearly marked Eventora demonstration listing for ${city.city}, ${city.state}; confirm event details with the organizer before attending.`,
          category,
          subcategory,
          organizerId: organizer._id,
          location: city.venue,
          address: `Demo venue, ${city.city}, ${city.state}`,
          city: city.city,
          district: city.district,
          state: city.state,
          pincode: city.pincode,
          coordinates: { type: 'Point', coordinates: city.coordinates },
          startDate,
          endDate,
          startTime: '09:00',
          endTime: '13:00',
          isFree,
          ticketPrice: isFree ? 0 : 250,
          images: [image],
          viewCount: (categoryIndex + 1) * 13 + (cityIndex + 1) * 21,
          imageMetadata: { url: image, source: 'Unsplash', alt: `${category} demo event in ${city.city}` },
          contactDetails: { email: organizer.email, phone: `+91 00000 0000${cityIndex + 1}` },
          sourceType: 'demo',
          sourceUrl,
          verificationStatus: 'approved',
          isActive: true,
          eventStatus: 'scheduled'
        } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      events.push({ event, category, city, cityIndex });
    }
  }

  for (const { event, category, city } of events) {
    const cityIndex = cities.findIndex((item) => item.city === city.city);
    const organizer = organizers[cityIndex];
    const sourceKey = `complete-${slug(category)}-${slug(city.city)}`;
    const group = await EventGroup.findOneAndUpdate(
      { sourceType: 'demo', sourceKey },
      { $set: {
        event: event._id,
        host: organizer._id,
        title: `${city.city} ${category} companions`,
        description: `Meet other attendees for ${event.title} and coordinate a friendly arrival plan.`,
        participantLimit: 12,
        meetingInstructions: 'Meet by the public entrance shortly before the event starts.',
        status: 'open',
        announcements: [{ text: 'Demo group: confirm final plans with the host before travelling.', host: organizer._id }]
      } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    const memberships = [
      { user: organizer, status: 'accepted' },
      { user: attendees[cityIndex], status: 'accepted' },
      { user: volunteers[cityIndex], status: 'pending' }
    ];
    for (const member of memberships) {
      const existing = await GroupMembership.findOne({ group: group._id, user: member.user._id });
      if (!existing) {
        await GroupMembership.create({
          group: group._id,
          event: event._id,
          user: member.user._id,
          status: member.status,
          sourceType: 'demo'
        });
      } else if (existing.sourceType === 'demo') {
        await GroupMembership.updateOne(
          { _id: existing._id, sourceType: 'demo' },
          { $set: { event: event._id, status: member.status } }
        );
      }
    }
    await GroupMembership.updateMany(
      { group: group._id, sourceType: 'demo', user: { $nin: memberships.map(({ user }) => user._id) } },
      { $set: { event: event._id, status: 'rejected' } }
    );
  }

  for (const user of users) {
    await NotificationPreference.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id, enabled: true, radiusKm: 25, reminderHours: 24, sourceType: 'demo' } },
      { upsert: true }
    );
  }

  for (let index = 0; index < events.length; index += 1) {
    const { event } = events[index];
    const cityIndex = index % cities.length;
    if (Math.floor(index / cities.length) < 4) {
      await SavedEvent.updateOne(
        { user: attendees[cityIndex]._id, event: event._id },
        { $setOnInsert: { user: attendees[cityIndex]._id, event: event._id, sourceType: 'demo' } },
        { upsert: true }
      );
    }
    if (index < 8) {
      const organizer = organizers[cityIndex];
      const attendee = attendees[cityIndex];
      const group = await EventGroup.findOne({ sourceType: 'demo', sourceKey: `complete-${slug(events[index].category)}-${slug(events[index].city.city)}` });
      const notificationTypes = [
        ['nearby_event', 'Nearby event alert', `A demo event is coming up in ${event.city}.`, attendee],
        ['event_reminder', 'Event reminder', `Remember ${event.title}.`, attendee],
        ['event_change', 'Event announcement', `A new demo event is available in ${event.city}.`, attendee],
        ['join_request', 'New join request', 'A demo attendee requested to join your group.', organizer],
        ['join_status', 'Join request approved', `Your demo request for ${group.title} was approved.`, attendee],
        ['group_announcement', 'Group announcement', `The host posted a demo update for ${group.title}.`, attendee]
      ];
      for (const [type, title, message, recipient] of notificationTypes) {
        const dedupeKey = `complete:${event._id}:${recipient._id}:${type}`;
        await Notification.updateOne(
          { user: recipient._id, dedupeKey },
          { $setOnInsert: {
            user: recipient._id,
            type,
            title,
            message,
            event: event._id,
            group: group._id,
            link: `/groups?group=${group._id}`,
            dedupeKey,
            sourceType: 'demo',
            read: type === 'event_change'
          } },
          { upsert: true }
        );
      }
    }
  }

  for (const { event } of [events[0], events[1]]) {
    const existing = await Report.findOne({ event: event._id, reporter: volunteers[0]._id });
    if (!existing) {
      await Report.create({
        event: event._id,
        reporter: volunteers[0]._id,
        reason: 'incorrect_location',
        details: 'Demo report record for dashboard review.',
        status: 'pending',
        sourceType: 'demo'
      });
    }
  }

  const [eventCount, demoUsers, demoGroups, demoNotifications, categoryCounts, demoMemberships, demoSavedEvents, demoReports] = await Promise.all([
    Event.countDocuments({ sourceType: 'demo', sourceUrl: /^demo:\/\/eventora\/complete\// }),
    User.countDocuments({ sourceType: 'demo' }),
    EventGroup.countDocuments({ sourceType: 'demo', sourceKey: /^complete-/ }),
    Notification.countDocuments({ sourceType: 'demo', dedupeKey: /^complete:/ }),
    Event.aggregate([
      { $match: { sourceType: 'demo', sourceUrl: /^demo:\/\/eventora\/complete\//, isActive: true, verificationStatus: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]),
    GroupMembership.countDocuments({ sourceType: 'demo' }),
    SavedEvent.countDocuments({ sourceType: 'demo' }),
    Report.countDocuments({ sourceType: 'demo' })
  ]);
  const deficientCategories = categories.map(([name]) => name).filter((name) => (categoryCounts.find((item) => item._id === name)?.count || 0) < 3);
  if (deficientCategories.length) throw new Error(`Seed verification failed for categories: ${deficientCategories.join(', ')}.`);
  console.log(`Complete demo seed finished in database "${mongoose.connection.name}".`);
  console.log(`${categories.length} categories; ${eventCount} complete demo events (3 per category); ${demoUsers} demo users; ${demoGroups} demo groups; ${demoMemberships} memberships; ${demoSavedEvents} saved events; ${demoNotifications} notifications; ${demoReports} reports.`);
} finally {
  await mongoose.disconnect();
}
