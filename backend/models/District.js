import mongoose from 'mongoose';

const districtSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  normalizedName: { type: String, required: true, trim: true, lowercase: true },
  state: { type: String, required: true, trim: true },
  normalizedState: { type: String, required: true, trim: true, lowercase: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  source: { type: String, default: 'Indian-Districts-TopoJSON/Census 2011-2016' },
  sourceYear: { type: String, default: '2011_c/2016_c' },
  sourceType: { type: String, enum: ['manual', 'demo'], default: 'manual' },
  aliases: [String],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

districtSchema.index({ normalizedState: 1, normalizedName: 1 }, { unique: true });
districtSchema.index({ coordinates: '2dsphere' });

export default mongoose.model('District', districtSchema);
