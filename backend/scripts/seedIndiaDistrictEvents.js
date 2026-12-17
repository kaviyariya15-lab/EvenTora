import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { feature } from 'topojson-client';
import District from '../models/District.js';
import Event from '../models/Event.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(scriptDir, '..', '.env') });

if (process.env.NODE_ENV === 'production') {
  console.error('India district demo seeding is disabled in production.');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}

const normalizeText = (value) => value
  .replace(/\s+/g, ' ')
  .replace(/\bDistrict\b/gi, '')
  .replace(/\*$/, '')
  .trim();

const normalizeKey = (value) => normalizeText(value).toLowerCase().replace(/[^a-z0-9]+/g, '');

const normalizeState = (value) => {
  const key = normalizeKey(value);
  const names = {
    andamannicobar: 'Andaman and Nicobar Islands',
    andamannicobarandislands: 'Andaman and Nicobar Islands',
    dadranagarhavelianddamananddiu: 'Dadra and Nagar Haveli and Daman and Diu',
    dadranagarhaveli: 'Dadra and Nagar Haveli and Daman and Diu',
    damananddiu: 'Dadra and Nagar Haveli and Daman and Diu',
    delhi: 'Delhi',
    nctofdelhi: 'Delhi',
    jammunkashmir: 'Jammu and Kashmir',
    jammukashmir: 'Jammu and Kashmir',
    orissa: 'Odisha',
    puducherry: 'Puducherry',
  };
  if (names[key]) return names[key];
  if (key === 'andamanandnicobar') return 'Andaman and Nicobar Islands';
  return normalizeText(value);
};

const stateAliases = {
  'Andaman and Nicobar': 'Andaman and Nicobar Islands',
  'JAMMU & KASHMIR': 'Jammu and Kashmir',
};

const collectNumbers = (geometry, output = []) => {
  if (!geometry) return output;
  if (typeof geometry[0] === 'number') {
    output.push([geometry[0], geometry[1]]);
  } else {
    for (const item of geometry) collectNumbers(item, output);
  }
  return output;
};

const centroidFromGeometry = (geometry) => {
  if (!geometry?.coordinates) return null;
  const points = collectNumbers(geometry.coordinates);
  if (!points.length) return null;
  const longitude = points.reduce((sum, point) => sum + point[0], 0) / points.length;
  const latitude = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))];
};

const topoPath = path.join(scriptDir, '..', 'data', 'india-districts.topojson');
if (!fs.existsSync(topoPath)) {
  console.error(`District TopoJSON not found: ${topoPath}`);
  process.exit(1);
}

const topology = JSON.parse(fs.readFileSync(topoPath, 'utf8'));
const districts = new Map();

for (const objectName of Object.keys(topology.objects)) {
  const collection = feature(topology, topology.objects[objectName]);
  for (const geoFeature of collection.features) {
    const properties = geoFeature.properties || {};
    let state = normalizeState(stateAliases[properties.st_nm] || properties.st_nm || '');
    let districtName = normalizeText(properties.district || '');
    if (!state || !districtName) continue;
    const coordinates = centroidFromGeometry(geoFeature.geometry);
    if (!coordinates) continue;

    const key = `${normalizeKey(state)}|${normalizeKey(districtName)}`;
    if (!districts.has(key)) {
      districts.set(key, {
        name: districtName,
        normalizedName: normalizeKey(districtName),
        state,
        normalizedState: normalizeKey(state),
        coordinates: { type: 'Point', coordinates },
        source: 'Indian-Districts-TopoJSON',
        sourceYear: properties.year || '2011_c',
        aliases: [districtName]
      });
    } else {
      const existing = districts.get(key);
      if (!existing.aliases.includes(districtName)) existing.aliases.push(districtName);
    }
  }
}

const imageMap = {
  'Education and Career': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=85',
  'Health and Awareness': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
  'Technology and Workshops': 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=85',
  'Sports and Fitness': 'https://images.unsplash.com/photo-1530137073520-4ea6a11f6f4e?auto=format&fit=crop&w=900&q=85',
  'Music and Culture': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  'Community and Volunteering': 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=85',
  'Government Awareness': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=900&q=85'
};

const templates = [
  { category: 'Education and Career', subcategory: 'Community Workshop', titleSuffix: 'Learning & Career Guidance', description: 'A district-level demo guidance session for students and job seekers covering skills, study pathways and career planning.', isFree: true, ticketPrice: 0 },
  { category: 'Health and Awareness', subcategory: 'Public Health Camp', titleSuffix: 'Community Health & Wellness Camp', description: 'A clearly labelled demo public wellness camp for basic health awareness and preventive-care information.', isFree: true, ticketPrice: 0 },
  { category: 'Technology and Workshops', subcategory: 'Technology Workshop', titleSuffix: 'Digital Skills Workshop', description: 'A district-level demo technology workshop introducing safe digital practices and practical emerging technology skills.', isFree: false, ticketPrice: 250 }
];

await mongoose.connect(process.env.MONGODB_URI);

const districtRecords = [...districts.values()];
const districtBulk = districtRecords.map((district) => ({
  updateOne: {
    filter: { normalizedState: district.normalizedState, normalizedName: district.normalizedName },
    update: { $set: district },
    upsert: true
  }
}));

const districtResult = await District.bulkWrite(districtBulk, { ordered: false });
console.log(`District master: ${districts.size} unique districts loaded (${districtResult.upsertedCount} inserted, ${districtResult.modifiedCount} updated).`);

const eventBulk = [];
const now = new Date('2027-01-01T00:00:00.000Z');

districtRecords.forEach((district, districtIndex) => {
  templates.forEach((template, templateIndex) => {
    const dateOffset = 30 + districtIndex * 3 + templateIndex * 7;
    const startDate = new Date(now);
    startDate.setUTCDate(startDate.getUTCDate() + dateOffset);
    const endDate = new Date(startDate);
    endDate.setUTCHours(startDate.getUTCHours() + 4);
    const seedKey = `${normalizeKey(district.state)}-${normalizeKey(district.name)}-${templateIndex + 1}`;
    const sourceUrl = `demo://eventora/district/${seedKey}`;
    const imageUrl = imageMap[template.category];

    eventBulk.push({
      updateOne: {
        filter: { sourceType: 'demo', sourceUrl },
        update: {
          $set: {
            title: `${district.name} ${template.titleSuffix}`,
            description: `${template.description} Demo data for ${district.name} district, ${district.state}.`,
            category: template.category,
            subcategory: template.subcategory,
            location: `${district.name} District Community Centre`,
            address: `Main public venue, ${district.name}, ${district.state}`,
            city: district.name,
            district: district.name,
            state: district.state,
            coordinates: district.coordinates,
            startDate,
            endDate,
            startTime: templateIndex === 0 ? '09:30' : templateIndex === 1 ? '08:00' : '14:00',
            endTime: templateIndex === 0 ? '13:30' : templateIndex === 1 ? '12:00' : '18:00',
            isFree: template.isFree,
            ticketPrice: template.ticketPrice,
            hasFood: false,
            images: [imageUrl],
            imageMetadata: { url: imageUrl, source: 'Unsplash', alt: `${template.category} event in ${district.name}` },
            sourceType: 'demo',
            sourceUrl,
            verificationStatus: 'approved',
            isActive: true,
            eventStatus: 'scheduled'
          }
        },
        upsert: true
      }
    });
  });

  if ((districtIndex + 1) % 100 === 0 || districtIndex + 1 === districtRecords.length) {
    console.log(`Prepared ${districtIndex + 1}/${districtRecords.length} districts (${(districtIndex + 1) * 3} demo events).`);
  }
});

let eventResult;
for (let i = 0; i < eventBulk.length; i += 500) {
  eventResult = await Event.bulkWrite(eventBulk.slice(i, i + 500), { ordered: false });
  console.log(`Seeded events ${Math.min(i + 500, eventBulk.length)}/${eventBulk.length}.`);
}

const demoCount = await Event.countDocuments({ sourceType: 'demo' });
const missingImages = await Event.countDocuments({ sourceType: 'demo', $or: [{ images: { $exists: false } }, { images: { $size: 0 } }] });
const missingCoordinates = await Event.countDocuments({ sourceType: 'demo', $or: [{ 'coordinates.coordinates': { $exists: false } }, { 'coordinates.coordinates': { $size: 0 } }] });

const districtsBelowThree = [];
for (const district of districtRecords) {
  const count = await Event.countDocuments({
    sourceType: 'demo',
    state: district.state,
    district: district.name,
    isActive: true
  });
  if (count < 3) districtsBelowThree.push(`${district.state}/${district.name}:${count}`);
}

console.log(`Final: ${districtRecords.length} districts, ${demoCount} demo events.`);
console.log(`Missing images: ${missingImages}; missing coordinates: ${missingCoordinates}; districts below 3 events: ${districtsBelowThree.length}`);
if (districtsBelowThree.length) console.log(districtsBelowThree.slice(0, 20).join('\n'));

await mongoose.disconnect();
