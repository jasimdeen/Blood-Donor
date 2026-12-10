import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { BLOOD_GROUPS, REQUEST_STATUSES, type BloodGroup, type RequestStatus } from '../../shared/constants.ts';
import {
  computeEligibility,
  maskMobileNumber,
  type AdminDonor,
  type AdminProfile,
  type BloodRequestRecord,
  type ContactMessageRecord,
  type DashboardAnalytics,
  type PublicDonor,
  type PublicStats,
} from '../../shared/types.ts';
import { env } from '../config/env.ts';
import { AdminModel } from '../models/Admin.ts';
import { BloodRequestModel } from '../models/BloodRequest.ts';
import { ContactMessageModel } from '../models/ContactMessage.ts';
import { DonorModel } from '../models/Donor.ts';
import {
  createInitialSeedData,
  type StoredBloodRequest,
  type StoredContactMessage,
  type StoredDonor,
} from './seedData.ts';

interface StoredAdmin {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
}

interface LocalDbFile {
  donors: StoredDonor[];
  requests: StoredBloodRequest[];
  messages: StoredContactMessage[];
  admins: StoredAdmin[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'blood-donor-db.json');

let usingMongo = false;
let localDb: LocalDbFile = { donors: [], requests: [], messages: [], admins: [] };

function persistLocalDb() {
  if (usingMongo) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localDb, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function loadLocalDb() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as Partial<LocalDbFile>;
      localDb = {
        donors: Array.isArray(parsed.donors) ? parsed.donors : [],
        requests: Array.isArray(parsed.requests) ? parsed.requests : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      };
      if (localDb.donors.length === 0 && localDb.requests.length === 0) {
        const seeded = createInitialSeedData();
        localDb.donors = seeded.donors;
        localDb.requests = seeded.requests;
        localDb.messages = seeded.messages;
        persistLocalDb();
      }
      return;
    } catch {
      // Fall through to re-seed cleanly
    }
  }
  const seeded = createInitialSeedData();
  localDb = {
    donors: seeded.donors,
    requests: seeded.requests,
    messages: seeded.messages,
    admins: [],
  };
  persistLocalDb();
}

export async function initializeDatabase(): Promise<{ mode: 'mongodb' | 'local' }> {
  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
      usingMongo = true;
      const donorCount = await DonorModel.countDocuments();
      if (donorCount === 0) {
        const seeded = createInitialSeedData();
        await DonorModel.insertMany(
          seeded.donors.map(({ _id: _omit, ...rest }) => ({
            ...rest,
            lastDonationDate: rest.lastDonationDate ? new Date(rest.lastDonationDate) : null,
            createdAt: new Date(rest.createdAt),
          }))
        );
        await BloodRequestModel.insertMany(
          seeded.requests.map(({ _id: _omit, ...rest }) => ({
            ...rest,
            donorId: null,
            requiredDate: new Date(rest.requiredDate),
            createdAt: new Date(rest.createdAt),
          }))
        );
        await ContactMessageModel.insertMany(
          seeded.messages.map(({ _id: _omit, ...rest }) => ({
            ...rest,
            createdAt: new Date(rest.createdAt),
          }))
        );
      }
      await syncEnvAdminIfConfigured();
      return { mode: 'mongodb' };
    } catch (err) {
      console.warn(
        '[DB] Could not connect to MONGODB_URI; falling back to local persistent JSON store.',
        err instanceof Error ? err.message : ''
      );
      usingMongo = false;
    }
  }

  loadLocalDb();
  await syncEnvAdminIfConfigured();
  return { mode: 'local' };
}

async function syncEnvAdminIfConfigured() {
  if (!env.adminEmail || !env.adminPassword) return;
  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  if (usingMongo) {
    await AdminModel.findOneAndUpdate(
      { email: env.adminEmail },
      {
        $set: {
          name: env.adminName,
          email: env.adminEmail,
          passwordHash,
          role: 'admin',
        },
      },
      { upsert: true, new: true }
    );
  } else {
    const existing = localDb.admins.find((a) => a.email === env.adminEmail);
    if (existing) {
      existing.passwordHash = passwordHash;
      existing.name = env.adminName;
    } else {
      localDb.admins.push({
        _id: `adm_${crypto.randomBytes(6).toString('hex')}`,
        name: env.adminName,
        email: env.adminEmail,
        passwordHash,
        role: 'admin',
      });
    }
    persistLocalDb();
  }
}

function toPublicDonor(d: StoredDonor): PublicDonor {
  return {
    _id: String(d._id),
    name: d.name,
    age: d.age,
    gender: d.gender,
    bloodGroup: d.bloodGroup,
    maskedMobile: maskMobileNumber(d.mobile),
    area: d.area,
    district: d.district,
    lastDonationDate: d.lastDonationDate ? new Date(d.lastDonationDate).toISOString() : null,
    isAvailable: Boolean(d.isAvailable),
    isVerified: Boolean(d.isVerified),
    eligibility: computeEligibility(d.lastDonationDate),
    createdAt: new Date(d.createdAt).toISOString(),
  };
}

function toAdminDonor(d: StoredDonor): AdminDonor {
  return {
    ...toPublicDonor(d),
    mobile: d.mobile,
    email: d.email || '',
  };
}

function toBloodRequestRecord(r: StoredBloodRequest): BloodRequestRecord {
  return {
    _id: String(r._id),
    receiverName: r.receiverName,
    mobile: r.mobile,
    bloodGroup: r.bloodGroup,
    units: r.units,
    hospital: r.hospital,
    area: r.area,
    district: r.district,
    urgency: r.urgency,
    requiredDate: new Date(r.requiredDate).toISOString(),
    note: r.note || '',
    donorId: r.donorId || null,
    status: r.status,
    createdAt: new Date(r.createdAt).toISOString(),
  };
}

function toContactMessageRecord(m: StoredContactMessage): ContactMessageRecord {
  return {
    _id: String(m._id),
    name: m.name,
    email: m.email,
    subject: m.subject,
    message: m.message,
    isRead: Boolean(m.isRead),
    createdAt: new Date(m.createdAt).toISOString(),
  };
}

async function getAllRawDonors(): Promise<StoredDonor[]> {
  if (usingMongo) {
    const docs = await DonorModel.find().sort({ createdAt: -1 }).lean();
    return docs.map((d) => ({
      _id: String(d._id),
      name: d.name,
      age: d.age,
      gender: d.gender,
      bloodGroup: d.bloodGroup,
      mobile: d.mobile,
      email: d.email || '',
      area: d.area,
      district: d.district,
      lastDonationDate: d.lastDonationDate ? new Date(d.lastDonationDate).toISOString() : null,
      isAvailable: Boolean(d.isAvailable),
      isVerified: Boolean(d.isVerified),
      createdAt: new Date(d.createdAt).toISOString(),
    }));
  }
  return [...localDb.donors].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

async function getAllRawRequests(): Promise<StoredBloodRequest[]> {
  if (usingMongo) {
    const docs = await BloodRequestModel.find().sort({ createdAt: -1 }).lean();
    return docs.map((r) => ({
      _id: String(r._id),
      receiverName: r.receiverName,
      mobile: r.mobile,
      bloodGroup: r.bloodGroup,
      units: r.units,
      hospital: r.hospital,
      area: r.area,
      district: r.district,
      urgency: r.urgency,
      requiredDate: new Date(r.requiredDate).toISOString(),
      note: r.note || '',
      donorId: r.donorId || null,
      status: r.status,
      createdAt: new Date(r.createdAt).toISOString(),
    }));
  }
  return [...localDb.requests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

async function getAllRawMessages(): Promise<StoredContactMessage[]> {
  if (usingMongo) {
    const docs = await ContactMessageModel.find().sort({ createdAt: -1 }).lean();
    return docs.map((m) => ({
      _id: String(m._id),
      name: m.name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      isRead: Boolean(m.isRead),
      createdAt: new Date(m.createdAt).toISOString(),
    }));
  }
  return [...localDb.messages].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export const repository = {
  // ---------------- PUBLIC ----------------
  async getPublicStats(): Promise<PublicStats> {
    const [donors, requests] = await Promise.all([getAllRawDonors(), getAllRawRequests()]);
    const bloodGroupCounts = Object.fromEntries(
      BLOOD_GROUPS.map((bg) => [bg, 0])
    ) as Record<BloodGroup, number>;

    let availableDonors = 0;
    let eligibleDonors = 0;

    for (const d of donors) {
      bloodGroupCounts[d.bloodGroup] = (bloodGroupCounts[d.bloodGroup] || 0) + 1;
      const eligible = computeEligibility(d.lastDonationDate).isEligible;
      if (d.isAvailable) availableDonors += 1;
      if (d.isAvailable && eligible) eligibleDonors += 1;
    }

    const fulfilledRequests = requests.filter((r) => r.status === 'Fulfilled').length;

    return {
      totalDonors: donors.length,
      availableDonors,
      eligibleDonors,
      fulfilledRequests,
      bloodGroupCounts,
    };
  },

  async queryPublicDonors(params: {
    district?: string;
    area?: string;
    bloodGroup?: string;
    availableOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    donors: PublicDonor[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const all = await getAllRawDonors();
    const filtered = all.filter((d) => {
      if (params.district && d.district.toLowerCase() !== params.district.toLowerCase()) return false;
      if (params.area && d.area.toLowerCase() !== params.area.toLowerCase()) return false;
      if (params.bloodGroup && d.bloodGroup !== params.bloodGroup) return false;
      if (params.availableOnly && !d.isAvailable) return false;
      return true;
    });

    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 9));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit);

    return {
      donors: slice.map(toPublicDonor),
      total,
      page,
      totalPages,
    };
  },

  async createDonor(input: {
    name: string;
    age: number;
    gender: StoredDonor['gender'];
    bloodGroup: BloodGroup;
    mobile: string;
    email?: string;
    area: string;
    district: string;
    lastDonationDate?: string | null;
    isAvailable: boolean;
    isVerified?: boolean;
  }): Promise<AdminDonor> {
    if (usingMongo) {
      const created = await DonorModel.create({
        name: input.name,
        age: input.age,
        gender: input.gender,
        bloodGroup: input.bloodGroup,
        mobile: input.mobile,
        email: input.email || '',
        area: input.area,
        district: input.district,
        lastDonationDate: input.lastDonationDate ? new Date(input.lastDonationDate) : null,
        isAvailable: input.isAvailable,
        isVerified: Boolean(input.isVerified),
      });
      return toAdminDonor({
        _id: String(created._id),
        name: created.name,
        age: created.age,
        gender: created.gender,
        bloodGroup: created.bloodGroup,
        mobile: created.mobile,
        email: created.email || '',
        area: created.area,
        district: created.district,
        lastDonationDate: created.lastDonationDate ? created.lastDonationDate.toISOString() : null,
        isAvailable: created.isAvailable,
        isVerified: created.isVerified,
        createdAt: created.createdAt.toISOString(),
      });
    }

    const record: StoredDonor = {
      _id: `dnr_${crypto.randomBytes(6).toString('hex')}`,
      name: input.name,
      age: input.age,
      gender: input.gender,
      bloodGroup: input.bloodGroup,
      mobile: input.mobile,
      email: input.email || '',
      area: input.area,
      district: input.district,
      lastDonationDate: input.lastDonationDate ? new Date(input.lastDonationDate).toISOString() : null,
      isAvailable: input.isAvailable,
      isVerified: Boolean(input.isVerified),
      createdAt: new Date().toISOString(),
    };
    localDb.donors.unshift(record);
    persistLocalDb();
    return toAdminDonor(record);
  },

  async createBloodRequest(input: {
    receiverName: string;
    mobile: string;
    bloodGroup: BloodGroup;
    units: number;
    hospital: string;
    area: string;
    district: string;
    urgency: StoredBloodRequest['urgency'];
    requiredDate: string;
    note?: string;
    donorId?: string | null;
  }): Promise<BloodRequestRecord> {
    if (usingMongo) {
      const created = await BloodRequestModel.create({
        receiverName: input.receiverName,
        mobile: input.mobile,
        bloodGroup: input.bloodGroup,
        units: input.units,
        hospital: input.hospital,
        area: input.area,
        district: input.district,
        urgency: input.urgency,
        requiredDate: new Date(input.requiredDate),
        note: input.note || '',
        donorId: input.donorId || null,
        status: 'Pending',
      });
      return toBloodRequestRecord({
        _id: String(created._id),
        receiverName: created.receiverName,
        mobile: created.mobile,
        bloodGroup: created.bloodGroup,
        units: created.units,
        hospital: created.hospital,
        area: created.area,
        district: created.district,
        urgency: created.urgency,
        requiredDate: created.requiredDate.toISOString(),
        note: created.note || '',
        donorId: created.donorId || null,
        status: created.status,
        createdAt: created.createdAt.toISOString(),
      });
    }

    const record: StoredBloodRequest = {
      _id: `req_${crypto.randomBytes(6).toString('hex')}`,
      receiverName: input.receiverName,
      mobile: input.mobile,
      bloodGroup: input.bloodGroup,
      units: input.units,
      hospital: input.hospital,
      area: input.area,
      district: input.district,
      urgency: input.urgency,
      requiredDate: new Date(input.requiredDate).toISOString(),
      note: input.note || '',
      donorId: input.donorId || null,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    localDb.requests.unshift(record);
    persistLocalDb();
    return toBloodRequestRecord(record);
  },

  async createContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<ContactMessageRecord> {
    if (usingMongo) {
      const created = await ContactMessageModel.create({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
        isRead: false,
      });
      return toContactMessageRecord({
        _id: String(created._id),
        name: created.name,
        email: created.email,
        subject: created.subject,
        message: created.message,
        isRead: created.isRead,
        createdAt: created.createdAt.toISOString(),
      });
    }

    const record: StoredContactMessage = {
      _id: `msg_${crypto.randomBytes(6).toString('hex')}`,
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    localDb.messages.unshift(record);
    persistLocalDb();
    return toContactMessageRecord(record);
  },

  // ---------------- ADMIN AUTH ----------------
  async getAdminCount(): Promise<number> {
    if (usingMongo) {
      return AdminModel.countDocuments();
    }
    return localDb.admins.length;
  },

  async findAdminByEmail(email: string): Promise<StoredAdmin | null> {
    const normalized = email.trim().toLowerCase();
    if (usingMongo) {
      const doc = await AdminModel.findOne({ email: normalized }).lean();
      if (!doc) return null;
      return {
        _id: String(doc._id),
        name: doc.name,
        email: doc.email,
        passwordHash: doc.passwordHash,
        role: doc.role,
      };
    }
    return localDb.admins.find((a) => a.email === normalized) || null;
  },

  async findAdminById(id: string): Promise<StoredAdmin | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findById(id).lean();
      if (!doc) return null;
      return {
        _id: String(doc._id),
        name: doc.name,
        email: doc.email,
        passwordHash: doc.passwordHash,
        role: doc.role,
      };
    }
    return localDb.admins.find((a) => a._id === id) || null;
  },

  async createInitialAdmin(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<AdminProfile> {
    const normalized = input.email.trim().toLowerCase();
    if (usingMongo) {
      const created = await AdminModel.create({
        name: input.name,
        email: normalized,
        passwordHash: input.passwordHash,
        role: 'admin',
      });
      return {
        _id: String(created._id),
        name: created.name,
        email: created.email,
        role: created.role,
      };
    }
    const record: StoredAdmin = {
      _id: `adm_${crypto.randomBytes(6).toString('hex')}`,
      name: input.name,
      email: normalized,
      passwordHash: input.passwordHash,
      role: 'admin',
    };
    localDb.admins.push(record);
    persistLocalDb();
    return {
      _id: record._id,
      name: record.name,
      email: record.email,
      role: record.role,
    };
  },

  async updateAdminProfile(
    id: string,
    updates: { name?: string; email?: string; passwordHash?: string }
  ): Promise<AdminProfile | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await AdminModel.findByIdAndUpdate(
        id,
        {
          $set: {
            ...(updates.name ? { name: updates.name } : {}),
            ...(updates.email ? { email: updates.email.trim().toLowerCase() } : {}),
            ...(updates.passwordHash ? { passwordHash: updates.passwordHash } : {}),
          },
        },
        { new: true }
      ).lean();
      if (!updated) return null;
      return {
        _id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: updated.role,
      };
    }

    const admin = localDb.admins.find((a) => a._id === id);
    if (!admin) return null;
    if (updates.name) admin.name = updates.name;
    if (updates.email) admin.email = updates.email.trim().toLowerCase();
    if (updates.passwordHash) admin.passwordHash = updates.passwordHash;
    persistLocalDb();
    return {
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
  },

  // ---------------- ADMIN ANALYTICS & MANAGEMENT ----------------
  async getDashboardAnalytics(): Promise<DashboardAnalytics> {
    const [donors, requests, messages] = await Promise.all([
      getAllRawDonors(),
      getAllRawRequests(),
      getAllRawMessages(),
    ]);

    const donorsByBloodGroup = BLOOD_GROUPS.map((bg) => {
      const groupDonors = donors.filter((d) => d.bloodGroup === bg);
      return {
        bloodGroup: bg,
        count: groupDonors.length,
        available: groupDonors.filter((d) => d.isAvailable).length,
      };
    });

    const requestsByStatus = REQUEST_STATUSES.map((st) => ({
      status: st,
      count: requests.filter((r) => r.status === st).length,
    }));

    // Build 14-day timeline
    const today = new Date();
    const timelineMap = new Map<string, { requests: number; fulfilled: number }>();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      timelineMap.set(key, { requests: 0, fulfilled: 0 });
    }
    for (const r of requests) {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      const bucket = timelineMap.get(key);
      if (bucket) {
        bucket.requests += 1;
        if (r.status === 'Fulfilled') bucket.fulfilled += 1;
      }
    }
    const requestsOverTime = Array.from(timelineMap.entries()).map(([iso, val]) => ({
      date: new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      }),
      requests: val.requests,
      fulfilled: val.fulfilled,
    }));

    return {
      summary: {
        totalDonors: donors.length,
        availableDonors: donors.filter((d) => d.isAvailable).length,
        totalRequests: requests.length,
        pendingRequests: requests.filter((r) => r.status === 'Pending').length,
        fulfilledRequests: requests.filter((r) => r.status === 'Fulfilled').length,
        unreadMessages: messages.filter((m) => !m.isRead).length,
      },
      donorsByBloodGroup,
      requestsByStatus,
      requestsOverTime,
      recentRequests: requests.slice(0, 8).map(toBloodRequestRecord),
    };
  },

  async listAdminDonors(params: {
    search?: string;
    bloodGroup?: string;
    district?: string;
    available?: string;
    verified?: string;
  }): Promise<AdminDonor[]> {
    const all = await getAllRawDonors();
    const q = (params.search || '').trim().toLowerCase();
    return all
      .filter((d) => {
        if (params.bloodGroup && d.bloodGroup !== params.bloodGroup) return false;
        if (params.district && d.district.toLowerCase() !== params.district.toLowerCase()) return false;
        if (params.available === 'true' && !d.isAvailable) return false;
        if (params.available === 'false' && d.isAvailable) return false;
        if (params.verified === 'true' && !d.isVerified) return false;
        if (params.verified === 'false' && d.isVerified) return false;
        if (q) {
          const hay = `${d.name} ${d.mobile} ${d.email} ${d.area} ${d.district} ${d.bloodGroup}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map(toAdminDonor);
  },

  async updateDonor(
    id: string,
    updates: Partial<{
      name: string;
      age: number;
      gender: StoredDonor['gender'];
      bloodGroup: BloodGroup;
      mobile: string;
      email: string;
      area: string;
      district: string;
      lastDonationDate: string | null;
      isAvailable: boolean;
      isVerified: boolean;
    }>
  ): Promise<AdminDonor | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const patch: Record<string, unknown> = { ...updates };
      if ('lastDonationDate' in updates) {
        patch.lastDonationDate = updates.lastDonationDate
          ? new Date(updates.lastDonationDate)
          : null;
      }
      const updated = await DonorModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      if (!updated) return null;
      return toAdminDonor({
        _id: String(updated._id),
        name: updated.name,
        age: updated.age,
        gender: updated.gender,
        bloodGroup: updated.bloodGroup,
        mobile: updated.mobile,
        email: updated.email || '',
        area: updated.area,
        district: updated.district,
        lastDonationDate: updated.lastDonationDate
          ? new Date(updated.lastDonationDate).toISOString()
          : null,
        isAvailable: Boolean(updated.isAvailable),
        isVerified: Boolean(updated.isVerified),
        createdAt: new Date(updated.createdAt).toISOString(),
      });
    }

    const target = localDb.donors.find((d) => d._id === id);
    if (!target) return null;
    if (updates.name !== undefined) target.name = updates.name;
    if (updates.age !== undefined) target.age = updates.age;
    if (updates.gender !== undefined) target.gender = updates.gender;
    if (updates.bloodGroup !== undefined) target.bloodGroup = updates.bloodGroup;
    if (updates.mobile !== undefined) target.mobile = updates.mobile;
    if (updates.email !== undefined) target.email = updates.email;
    if (updates.area !== undefined) target.area = updates.area;
    if (updates.district !== undefined) target.district = updates.district;
    if (updates.lastDonationDate !== undefined) {
      target.lastDonationDate = updates.lastDonationDate
        ? new Date(updates.lastDonationDate).toISOString()
        : null;
    }
    if (updates.isAvailable !== undefined) target.isAvailable = updates.isAvailable;
    if (updates.isVerified !== undefined) target.isVerified = updates.isVerified;
    persistLocalDb();
    return toAdminDonor(target);
  },

  async deleteDonor(id: string): Promise<boolean> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await DonorModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const idx = localDb.donors.findIndex((d) => d._id === id);
    if (idx === -1) return false;
    localDb.donors.splice(idx, 1);
    persistLocalDb();
    return true;
  },

  async listAdminRequests(params: {
    search?: string;
    status?: string;
    urgency?: string;
    bloodGroup?: string;
  }): Promise<BloodRequestRecord[]> {
    const all = await getAllRawRequests();
    const q = (params.search || '').trim().toLowerCase();
    return all
      .filter((r) => {
        if (params.status && r.status !== params.status) return false;
        if (params.urgency && r.urgency !== params.urgency) return false;
        if (params.bloodGroup && r.bloodGroup !== params.bloodGroup) return false;
        if (q) {
          const hay = `${r.receiverName} ${r.mobile} ${r.hospital} ${r.area} ${r.district} ${r.bloodGroup}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map(toBloodRequestRecord);
  },

  async getRequestWithMatchingDonors(id: string): Promise<{
    request: BloodRequestRecord;
    matchingDonors: AdminDonor[];
    districtFallbackDonors: AdminDonor[];
  } | null> {
    const [requests, donors] = await Promise.all([getAllRawRequests(), getAllRawDonors()]);
    const req = requests.find((r) => r._id === id);
    if (!req) return null;

    const eligibleAvailableSameBlood = donors
      .filter(
        (d) =>
          d.bloodGroup === req.bloodGroup &&
          d.isAvailable &&
          computeEligibility(d.lastDonationDate).isEligible
      )
      .map(toAdminDonor);

    const exactAreaMatches = eligibleAvailableSameBlood.filter(
      (d) => d.area.toLowerCase() === req.area.toLowerCase()
    );
    const districtFallback = eligibleAvailableSameBlood.filter(
      (d) =>
        d.area.toLowerCase() !== req.area.toLowerCase() &&
        d.district.toLowerCase() === req.district.toLowerCase()
    );

    return {
      request: toBloodRequestRecord(req),
      matchingDonors: exactAreaMatches,
      districtFallbackDonors: districtFallback,
    };
  },

  async updateRequestStatus(id: string, status: RequestStatus): Promise<BloodRequestRecord | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await BloodRequestModel.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true }
      ).lean();
      if (!updated) return null;
      return toBloodRequestRecord({
        _id: String(updated._id),
        receiverName: updated.receiverName,
        mobile: updated.mobile,
        bloodGroup: updated.bloodGroup,
        units: updated.units,
        hospital: updated.hospital,
        area: updated.area,
        district: updated.district,
        urgency: updated.urgency,
        requiredDate: new Date(updated.requiredDate).toISOString(),
        note: updated.note || '',
        donorId: updated.donorId || null,
        status: updated.status,
        createdAt: new Date(updated.createdAt).toISOString(),
      });
    }

    const target = localDb.requests.find((r) => r._id === id);
    if (!target) return null;
    target.status = status;
    persistLocalDb();
    return toBloodRequestRecord(target);
  },

  async deleteRequest(id: string): Promise<boolean> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await BloodRequestModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const idx = localDb.requests.findIndex((r) => r._id === id);
    if (idx === -1) return false;
    localDb.requests.splice(idx, 1);
    persistLocalDb();
    return true;
  },

  async listMessages(): Promise<ContactMessageRecord[]> {
    const all = await getAllRawMessages();
    return all.map(toContactMessageRecord);
  },

  async markMessageRead(id: string, isRead: boolean): Promise<ContactMessageRecord | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await ContactMessageModel.findByIdAndUpdate(
        id,
        { $set: { isRead } },
        { new: true }
      ).lean();
      if (!updated) return null;
      return toContactMessageRecord({
        _id: String(updated._id),
        name: updated.name,
        email: updated.email,
        subject: updated.subject,
        message: updated.message,
        isRead: Boolean(updated.isRead),
        createdAt: new Date(updated.createdAt).toISOString(),
      });
    }
    const target = localDb.messages.find((m) => m._id === id);
    if (!target) return null;
    target.isRead = isRead;
    persistLocalDb();
    return toContactMessageRecord(target);
  },

  async deleteMessage(id: string): Promise<boolean> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ContactMessageModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const idx = localDb.messages.findIndex((m) => m._id === id);
    if (idx === -1) return false;
    localDb.messages.splice(idx, 1);
    persistLocalDb();
    return true;
  },
};
