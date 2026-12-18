import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Event from '../models/Event.js';

dotenv.config({ path: new URL('../.env', import.meta.url) });

const demoEvents = [
  {
    seedKey: 'chennai-ai-summit',
    title: 'Chennai AI & Robotics Summit',
    description: 'A practical technology meetup covering artificial intelligence, robotics and startup opportunities.',
    category: 'Technology', subcategory: 'AI and Robotics', location: 'Chennai Trade Centre',
    address: 'Nandambakkam, Chennai', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', pincode: '600089',
    coordinates: [80.2005, 13.0109], startDate: '2027-01-18T09:00:00.000Z', endDate: '2027-01-18T17:00:00.000Z',
    startTime: '09:00', endTime: '17:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'coimbatore-design-workshop',
    title: 'Coimbatore Product Design Workshop',
    description: 'Hands-on workshop for students and professionals exploring user research and interface design.',
    category: 'Education', subcategory: 'Workshop', location: 'PSG Tech Convention Centre',
    address: 'Peelamedu, Coimbatore', city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', pincode: '641004',
    coordinates: [77.0250, 11.0240], startDate: '2027-01-23T09:30:00.000Z', endDate: '2027-01-23T16:30:00.000Z',
    startTime: '09:30', endTime: '16:30', isFree: false, ticketPrice: 499,
  },
  {
    seedKey: 'bengaluru-health-screening',
    title: 'Bengaluru Community Health Screening',
    description: 'A public health camp offering basic screening, physician consultation and wellness guidance.',
    category: 'Health', subcategory: 'Medical Camp', location: 'Cubbon Park Health Pavilion',
    address: 'Cubbon Park, Bengaluru', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pincode: '560001',
    coordinates: [77.5954, 12.9762], startDate: '2027-02-06T08:00:00.000Z', endDate: '2027-02-06T14:00:00.000Z',
    startTime: '08:00', endTime: '14:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'mumbai-marathon',
    title: 'Mumbai Coastal Community Run',
    description: 'A family-friendly community run along the coastal district promoting fitness and outdoor activity.',
    category: 'Sports', subcategory: 'Marathon', location: 'Worli Seaface',
    address: 'Worli, Mumbai', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', pincode: '400018',
    coordinates: [72.8181, 19.0180], startDate: '2027-02-14T06:00:00.000Z', endDate: '2027-02-14T10:00:00.000Z',
    startTime: '06:00', endTime: '10:00', isFree: false, ticketPrice: 299,
  },
  {
    seedKey: 'delhi-culture-festival',
    title: 'Delhi Folk Culture Festival',
    description: 'A public celebration of Indian folk music, dance, craft traditions and community storytelling.',
    category: 'Culture', subcategory: 'Festival', location: 'India Habitat Centre',
    address: 'Lodhi Road, New Delhi', city: 'Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110003',
    coordinates: [77.2240, 28.5905], startDate: '2027-02-20T11:00:00.000Z', endDate: '2027-02-20T20:30:00.000Z',
    startTime: '11:00', endTime: '20:30', isFree: false, ticketPrice: 350,
  },
  {
    seedKey: 'chennai-youth-music',
    title: 'Chennai Youth Indie Music Night',
    description: 'An evening showcase featuring independent musicians and emerging bands from Chennai.',
    category: 'Music', subcategory: 'Live Music', location: 'The Music Academy',
    address: 'T. Nagar, Chennai', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', pincode: '600017',
    coordinates: [80.2350, 13.0479], startDate: '2027-03-05T18:00:00.000Z', endDate: '2027-03-05T22:00:00.000Z',
    startTime: '18:00', endTime: '22:00', isFree: false, ticketPrice: 600,
  },
  {
    seedKey: 'coimbatore-community-cleanup',
    title: 'Coimbatore Neighbourhood Clean-Up',
    description: 'A volunteer-led neighbourhood clean-up and waste segregation awareness drive.',
    category: 'Community', subcategory: 'Volunteering', location: 'VOC Park',
    address: 'Coimbatore Central', city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', pincode: '641018',
    coordinates: [76.9558, 11.0080], startDate: '2027-03-09T07:00:00.000Z', endDate: '2027-03-09T11:00:00.000Z',
    startTime: '07:00', endTime: '11:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'bengaluru-cyber-awareness',
    title: 'Bengaluru Cyber Safety Awareness',
    description: 'An awareness session on digital fraud prevention, secure accounts and online safety.',
    category: 'Government Awareness', subcategory: 'Cyber Safety', location: 'BBMP Community Hall',
    address: 'Indiranagar, Bengaluru', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pincode: '560038',
    coordinates: [77.6409, 12.9719], startDate: '2027-03-14T10:00:00.000Z', endDate: '2027-03-14T13:00:00.000Z',
    startTime: '10:00', endTime: '13:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'mumbai-career-fair',
    title: 'Mumbai Career and Skills Fair',
    description: 'A public career fair connecting students and job seekers with employers and training providers.',
    category: 'Education', subcategory: 'Career Fair', location: 'NESCO Exhibition Centre',
    address: 'Goregaon, Mumbai', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', pincode: '400063',
    coordinates: [72.8498, 19.1478], startDate: '2027-03-20T09:00:00.000Z', endDate: '2027-03-20T17:00:00.000Z',
    startTime: '09:00', endTime: '17:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'delhi-sports-yoga',
    title: 'Delhi Sunrise Yoga Session',
    description: 'A guided community yoga morning focused on mobility, breathing and wellbeing.',
    category: 'Sports', subcategory: 'Yoga', location: 'Lodhi Gardens',
    address: 'Lodhi Gardens, New Delhi', city: 'Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110003',
    coordinates: [77.2223, 28.5921], startDate: '2027-03-28T06:00:00.000Z', endDate: '2027-03-28T08:00:00.000Z',
    startTime: '06:00', endTime: '08:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'chennai-government-camp',
    title: 'Chennai Public Services Awareness Camp',
    description: 'A government public service information camp covering civic documentation and citizen support.',
    category: 'Government Awareness', subcategory: 'Public Services', location: 'Ripon Building Grounds',
    address: 'Park Town, Chennai', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', pincode: '600003',
    coordinates: [80.2718, 13.0827], startDate: '2027-04-03T09:00:00.000Z', endDate: '2027-04-03T16:00:00.000Z',
    startTime: '09:00', endTime: '16:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'bengaluru-hackathon',
    title: 'Bengaluru Civic Tech Hackathon',
    description: 'A weekend civic technology event for teams building public service and accessibility solutions.',
    category: 'Technology', subcategory: 'Hackathon', location: 'PES University Campus',
    address: 'Electronic City, Bengaluru', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pincode: '560100',
    coordinates: [77.6642, 12.8421], startDate: '2027-04-10T08:00:00.000Z', endDate: '2027-04-11T18:00:00.000Z',
    startTime: '08:00', endTime: '18:00', isFree: false, ticketPrice: 750,
  },
  {
    seedKey: 'mumbai-blood-donation',
    title: 'Mumbai Voluntary Blood Donation Camp',
    description: 'A public volunteer blood donation drive conducted with on-site medical staff and identity screening.',
    category: 'Health', subcategory: 'Blood Donation', location: 'Mumbai Marathi Granthsangrahalaya',
    address: 'Dadar, Mumbai', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', pincode: '400014',
    coordinates: [72.8370, 19.0179], startDate: '2027-04-18T08:30:00.000Z', endDate: '2027-04-18T15:30:00.000Z',
    startTime: '08:30', endTime: '15:30', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'delhi-community-book-fair',
    title: 'Delhi Community Book and Reading Fair',
    description: "A public reading festival with author talks, book exchanges and children's storytelling sessions.",
    category: 'Community', subcategory: 'Exhibition', location: 'Central Park, Connaught Place',
    address: 'Connaught Place, New Delhi', city: 'Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110001',
    coordinates: [77.2188, 28.6328], startDate: '2027-04-24T10:00:00.000Z', endDate: '2027-04-24T19:00:00.000Z',
    startTime: '10:00', endTime: '19:00', isFree: true, ticketPrice: 0,
  },
  {
    seedKey: 'coimbatore-classical-music',
    title: 'Coimbatore Classical Music Evening',
    description: 'A public classical music concert featuring instrumental and vocal performances.',
    category: 'Music', subcategory: 'Concert', location: 'Bharatiya Vidya Bhavan',
    address: 'Gandhipuram, Coimbatore', city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', pincode: '641012',
    coordinates: [76.9678, 11.0175], startDate: '2027-05-02T18:00:00.000Z', endDate: '2027-05-02T21:00:00.000Z',
    startTime: '18:00', endTime: '21:00', isFree: false, ticketPrice: 400,
  }
];

const indiaEventDate = (dateValue, timeValue) => {
  const [year, month, day] = dateValue.slice(0, 10).split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 330 * 60 * 1000);
};

if (process.env.NODE_ENV === 'production') {
  console.error('Demo event seeding is disabled in production.');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
if (mongoose.connection.name !== 'eventora') {
  await mongoose.disconnect();
  throw new Error(`Refusing to seed database "${mongoose.connection.name || 'unknown'}"; expected "eventora".`);
}

const legacyImageMap = {
  Technology: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=85',
  Education: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=85',
  Health: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
  Sports: 'https://images.unsplash.com/photo-1530137073520-4ea6a11f6f4e?auto=format&fit=crop&w=900&q=85',
  Culture: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  Music: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  Community: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=85',
  'Government Awareness': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=900&q=85'
};

let inserted = 0;
let updated = 0;
for (const event of demoEvents) {
  const { seedKey, ...data } = event;
  const sourceUrl = `demo://eventora/${seedKey}`;
  const result = await Event.updateOne(
    { sourceType: 'demo', sourceUrl },
    {
      $set: {
        ...data,
        images: [legacyImageMap[data.category] || legacyImageMap.Community],
        imageMetadata: { url: legacyImageMap[data.category] || legacyImageMap.Community, source: 'Unsplash', alt: `${data.category} event in ${data.city}` },
        coordinates: { type: 'Point', coordinates: data.coordinates },
        startDate: indiaEventDate(data.startDate, data.startTime),
        endDate: indiaEventDate(data.endDate, data.endTime),
        sourceType: 'demo',
        sourceUrl,
        verificationStatus: 'approved',
        isActive: true,
        eventStatus: 'scheduled'
      }
    },
    { upsert: true }
  );
  if (result.upsertedCount) inserted++;
  else if (result.modifiedCount) updated++;
}

console.log(`Demo seed complete: ${inserted} inserted, ${updated} updated, ${demoEvents.length - inserted - updated} unchanged.`);
await mongoose.disconnect();
