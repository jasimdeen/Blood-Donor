import type { BloodGroup, Gender, RequestStatus, UrgencyLevel } from './constants.ts';

export interface DonorEligibility {
  isEligible: boolean;
  label: string;
  nextEligibleDate: string | null;
  daysRemaining: number;
}

export interface PublicDonor {
  _id: string;
  name: string;
  age: number;
  gender: Gender;
  bloodGroup: BloodGroup;
  maskedMobile: string;
  area: string;
  district: string;
  lastDonationDate: string | null;
  isAvailable: boolean;
  isVerified: boolean;
  eligibility: DonorEligibility;
  createdAt: string;
}

export interface AdminDonor extends PublicDonor {
  mobile: string;
  email: string;
}

export interface BloodRequestRecord {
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
  donorId?: string | null;
  status: RequestStatus;
  acceptedDonorName?: string | null;
  acceptedAt?: string | null;
  donorResponseNote?: string;
  createdAt: string;
}

export interface RequestNotificationRecord {
  _id: string;
  recipientUserId: string;
  requestId: string;
  donorId: string | null;
  donorName: string;
  donorBloodGroup: string;
  donorMaskedMobile: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DonorIncomingRequest {
  _id: string;
  receiverName: string;
  bloodGroup: BloodGroup;
  units: number;
  hospital: string;
  area: string;
  district: string;
  urgency: UrgencyLevel;
  requiredDate: string;
  note: string;
  donorId?: string | null;
  status: RequestStatus;
  acceptedDonorName?: string | null;
  acceptedAt?: string | null;
  donorResponseNote?: string;
  createdAt: string;
  myDonorId: string;
  myDonorName: string;
}

export interface BloodCampRecord {
  _id: string;
  title: string;
  organizer: string;
  venue: string;
  area: string;
  district: string;
  campDate: string;
  timeSlot: string;
  contactMobile: string;
  isActive: boolean;
  createdAt: string;
}

export interface ContactMessageRecord {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminProfile {
  _id: string;
  name: string;
  email: string;
  role: string;
}

export interface PublicStats {
  totalDonors: number;
  availableDonors: number;
  eligibleDonors: number;
  fulfilledRequests: number;
  bloodGroupCounts: Record<BloodGroup, number>;
}

export interface DashboardAnalytics {
  summary: {
    totalDonors: number;
    availableDonors: number;
    totalRequests: number;
    pendingRequests: number;
    fulfilledRequests: number;
    unreadMessages: number;
  };
  donorsByBloodGroup: Array<{ bloodGroup: BloodGroup; count: number; available: number }>;
  requestsByStatus: Array<{ status: RequestStatus; count: number }>;
  requestsOverTime: Array<{ date: string; requests: number; fulfilled: number }>;
  recentRequests: BloodRequestRecord[];
}

export function maskMobileNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 4) return 'XXXXXXXXXX';
  const last10 = digits.length > 10 ? digits.slice(-10) : digits;
  const start = last10.slice(0, 2);
  const end = last10.slice(-2);
  const maskedLength = Math.max(4, last10.length - 4);
  return `${start}${'X'.repeat(maskedLength)}${end}`;
}

export function formatShortDate(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function computeEligibility(lastDonationDate?: string | Date | null): DonorEligibility {
  if (!lastDonationDate) {
    return {
      isEligible: true,
      label: 'Eligible',
      nextEligibleDate: null,
      daysRemaining: 0,
    };
  }

  const parsed = typeof lastDonationDate === 'string' ? new Date(lastDonationDate) : lastDonationDate;
  if (Number.isNaN(parsed.getTime())) {
    return {
      isEligible: true,
      label: 'Eligible',
      nextEligibleDate: null,
      daysRemaining: 0,
    };
  }

  const cooldownMs = 90 * 24 * 60 * 60 * 1000;
  const nextEligible = new Date(parsed.getTime() + cooldownMs);
  const now = new Date();
  const diffMs = nextEligible.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      isEligible: true,
      label: 'Eligible',
      nextEligibleDate: null,
      daysRemaining: 0,
    };
  }

  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const formatted = formatShortDate(nextEligible);

  return {
    isEligible: false,
    label: `Not eligible (available after ${formatted})`,
    nextEligibleDate: nextEligible.toISOString(),
    daysRemaining,
  };
}
