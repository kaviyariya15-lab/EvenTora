import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, required: true, index: true },
  subcategory: String,
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  location: { type: String, required: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number],
      validate: {
        validator: (value) => value.length === 2 &&
          value[0] >= -180 && value[0] <= 180 &&
          value[1] >= -90 && value[1] <= 90,
        message: 'Coordinates must be [longitude, latitude]'
      }
    }
  },
  address: String,
  city: { type: String, required: true, index: true },
  district: String,
  state: { type: String, required: true, index: true },
  pincode: String,
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  startTime: String,
  endTime: String,
  isFree: { type: Boolean, default: true },
  ticketPrice: { type: Number, min: 0, default: 0 },
  hasFood: { type: Boolean, default: false },
  foodDetails: String,
  images: [String],
  viewCount: { type: Number, min: 0, default: 0 },
  imageMetadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  contactDetails: mongoose.Schema.Types.Mixed,
  registrationUrl: String,
  sourceType: { type: String, enum: ['manual', 'organizer', 'official', 'rss', 'api', 'demo'], default: 'manual' },
  sourceUrl: String,
  verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  eventStatus: { type: String, enum: ['scheduled', 'postponed', 'cancelled', 'completed'], default: 'scheduled' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

eventSchema.index({ coordinates: '2dsphere' });
eventSchema.index({ title: 'text', description: 'text', city: 'text', state: 'text', category: 'text' });

export default mongoose.model('Event', eventSchema);
