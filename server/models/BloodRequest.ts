import mongoose, { Schema, type Document } from 'mongoose';
import {
  BLOOD_GROUPS,
  REQUEST_STATUSES,
  URGENCY_LEVELS,
  type BloodGroup,
  type RequestStatus,
  type UrgencyLevel,
} from '../../shared/constants.ts';

export interface IBloodRequestDocument extends Document {
  receiverName: string;
  mobile: string;
  bloodGroup: BloodGroup;
  units: number;
  hospital: string;
  area: string;
  district: string;
  urgency: UrgencyLevel;
  requiredDate: Date;
  note: string;
  donorId: string | null;
  status: RequestStatus;
  createdAt: Date;
}

const bloodRequestSchema = new Schema<IBloodRequestDocument>(
  {
    receiverName: { type: String, required: true, trim: true, maxlength: 100 },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    bloodGroup: { type: String, required: true, enum: BLOOD_GROUPS, index: true },
    units: { type: Number, required: true, min: 1, max: 10 },
    hospital: { type: String, required: true, trim: true, maxlength: 150 },
    area: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    urgency: { type: String, required: true, enum: URGENCY_LEVELS, default: 'Urgent', index: true },
    requiredDate: { type: Date, required: true },
    note: { type: String, default: '', trim: true, maxlength: 500 },
    donorId: { type: String, default: null },
    status: { type: String, required: true, enum: REQUEST_STATUSES, default: 'Pending', index: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const BloodRequestModel =
  (mongoose.models.BloodRequest as mongoose.Model<IBloodRequestDocument>) ||
  mongoose.model<IBloodRequestDocument>('BloodRequest', bloodRequestSchema);
