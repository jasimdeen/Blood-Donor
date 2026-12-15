import type { BloodGroup, Gender, RequestStatus, UrgencyLevel } from '../../shared/constants.ts';

export interface StoredDonor {
  _id: string;
  name: string;
  age: number;
  gender: Gender;
  bloodGroup: BloodGroup;
  mobile: string;
  email: string;
  area: string;
  district: string;
  lastDonationDate: string | null;
  isAvailable: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface StoredBloodRequest {
  _id: string;
  receiverName: string;
  mobile: string;
  bloodGroup: BloodGroup;
  units: number;
  hospital: string;
  area: string;
  district: string;
  urgency: UrgencyLevel;
  requiredDate: string;
  note: string;
  donorId: string | null;
  status: RequestStatus;
  createdAt: string;
}

export interface StoredContactMessage {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function createInitialSeedData(): {
  donors: StoredDonor[];
  requests: StoredBloodRequest[];
  messages: StoredContactMessage[];
} {
  return {
    donors: [],
    requests: [],
    messages: [],
  };
}
