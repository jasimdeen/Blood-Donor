import mongoose, { Schema, type Document } from 'mongoose';
import { BLOOD_GROUPS, GENDERS, type BloodGroup, type Gender } from '../../shared/constants.ts';

export interface IDonorDocument extends Document {
  name: string;
  age: number;
  gender: Gender;
  bloodGroup: BloodGroup;
  mobile: string;
  email: string;
  area: string;
  district: string;
  lastDonationDate: Date | null;
  isAvailable: boolean;
  isVerified: boolean;
  createdAt: Date;
}

const donorSchema = new Schema<IDonorDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    age: { type: Number, required: true, min: 18, max: 65 },
    gender: { type: String, required: true, enum: GENDERS },
    bloodGroup: { type: String, required: true, enum: BLOOD_GROUPS, index: true },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 120 },
    area: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    lastDonationDate: { type: Date, default: null },
    isAvailable: { type: Boolean, default: true, index: true },
    isVerified: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

donorSchema.index({ bloodGroup: 1, district: 1, area: 1, isAvailable: 1 });

export const DonorModel =
  (mongoose.models.Donor as mongoose.Model<IDonorDocument>) ||
  mongoose.model<IDonorDocument>('Donor', donorSchema);
