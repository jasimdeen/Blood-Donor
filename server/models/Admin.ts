import mongoose, { Schema, type Document } from 'mongoose';

export interface IAdminDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: string;
}

const adminSchema = new Schema<IAdminDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 120 },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'admin', enum: ['admin', 'superadmin'] },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

export const AdminModel =
  (mongoose.models.Admin as mongoose.Model<IAdminDocument>) ||
  mongoose.model<IAdminDocument>('Admin', adminSchema);
