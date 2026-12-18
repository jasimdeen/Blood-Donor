import {
  BLOOD_GROUPS,
  REQUEST_STATUSES,
  getCompatibleDonorGroups,
  type BloodGroup,
  type Gender,
  type RequestStatus,
  type UrgencyLevel,
} from '../../shared/constants.ts';
import {
  computeEligibility,
  maskMobileNumber,
  type AdminDonor,
  type AdminProfile,
  type BloodCampRecord,
  type BloodRequestRecord,
  type ContactMessageRecord,
  type DashboardAnalytics,
  type DonorIncomingRequest,
  type PublicDonor,
  type RequestNotificationRecord,
} from '../../shared/types.ts';
import { supabase, supabasePublishableKey, supabaseUrl } from './supabaseClient.ts';

interface DbDonorRow {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  blood_group: BloodGroup;
  masked_mobile: string;
  area: string;
  district: string;
  last_donation_date: string | null;
  is_available: boolean;
  is_verified: boolean;
  created_at: string;
  donor_contacts?: { mobile: string; email: string } | Array<{ mobile: string; email: string }> | null;
}

interface DbRequestRow {
  id: string;
  receiver_name: string;
  mobile: string;
  blood_group: BloodGroup;
  units: number;
  hospital: string;
  area: string;
  district: string;
  urgency: UrgencyLevel;
  required_date: string;
  note: string;
  donor_id: string | null;
  status: RequestStatus;
  accepted_donor_name?: string | null;
  accepted_at?: string | null;
  donor_response_note?: string | null;
  created_at: string;
}

interface DbNotificationRow {
  id: string;
  recipient_user_id: string;
  request_id: string;
  donor_id: string | null;
  donor_name: string;
  donor_blood_group: string;
  donor_masked_mobile: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface DbMessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface DbCampRow {
  id: string;
  title: string;
  organizer: string;
  venue: string;
  area: string;
  district: string;
  camp_date: string;
  time_slot: string;
  contact_mobile: string;
  is_active: boolean;
  created_at: string;
}

function mapDbCampRow(row: DbCampRow): BloodCampRecord {
  return {
    _id: row.id,
    title: row.title,
    organizer: row.organizer,
    venue: row.venue,
    area: row.area,
    district: row.district,
    campDate: row.camp_date,
    timeSlot: row.time_slot,
    contactMobile: row.contact_mobile,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

function getClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }
  return supabase;
}

function toPublicDonor(row: DbDonorRow): PublicDonor {
  return {
    _id: row.id,
    name: row.name,
    age: row.age,
    gender: row.gender,
    bloodGroup: row.blood_group,
    maskedMobile: row.masked_mobile,
    area: row.area,
    district: row.district,
    lastDonationDate: row.last_donation_date,
    isAvailable: row.is_available,
    isVerified: row.is_verified,
    eligibility: computeEligibility(row.last_donation_date),
    createdAt: row.created_at,
  };
}

function toAdminDonor(row: DbDonorRow): AdminDonor {
  const contact = Array.isArray(row.donor_contacts) ? row.donor_contacts[0] : row.donor_contacts;
  return {
    ...toPublicDonor(row),
    mobile: contact?.mobile || '',
    email: contact?.email || '',
  };
}

export function mapDbRequestRow(row: DbRequestRow): BloodRequestRecord {
  return {
    _id: row.id,
    receiverName: row.receiver_name,
    mobile: row.mobile,
    bloodGroup: row.blood_group,
    units: row.units,
    hospital: row.hospital,
    area: row.area,
    district: row.district,
    urgency: row.urgency,
    requiredDate: row.required_date,
    note: row.note || '',
    donorId: row.donor_id,
    status: row.status,
    acceptedDonorName: row.accepted_donor_name ?? null,
    acceptedAt: row.accepted_at ?? null,
    donorResponseNote: row.donor_response_note ?? '',
    createdAt: row.created_at,
  };
}

export function mapDbNotificationRow(row: DbNotificationRow): RequestNotificationRecord {
  return {
    _id: row.id,
    recipientUserId: row.recipient_user_id,
    requestId: row.request_id,
    donorId: row.donor_id,
    donorName: row.donor_name,
    donorBloodGroup: row.donor_blood_group,
    donorMaskedMobile: row.donor_masked_mobile,
    title: row.title,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

export function mapDbMessageRow(row: DbMessageRow): ContactMessageRecord {
  return {
    _id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

function sanitizeCsvCell(val: unknown): string {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toAdminProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}): AdminProfile {
  return {
    _id: user.id,
    name: typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()
      ? user.user_metadata.name
      : 'Regional Coordinator',
    email: user.email || '',
    role: typeof user.app_metadata?.role === 'string' ? user.app_metadata.role : 'admin',
  };
}

async function callAdminAuthFunction(method: 'GET' | 'POST', body?: unknown) {
  const res = await fetch(`${supabaseUrl}/functions/v1/admin-auth`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      apikey: supabasePublishableKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(typeof json.error === 'string' ? json.error : 'Authentication request failed');
  }
  return json;
}

async function fetchAdminDonors(params: Record<string, unknown> = {}): Promise<AdminDonor[]> {
  const client = getClient();
  let query = client
    .from('donors')
    .select('*, donor_contacts(mobile, email)')
    .order('created_at', { ascending: false });

  if (typeof params.bloodGroup === 'string' && params.bloodGroup) {
    query = query.eq('blood_group', params.bloodGroup);
  }
  if (typeof params.district === 'string' && params.district) {
    query = query.eq('district', params.district);
  }
  if (params.available === 'true') {
    query = query.eq('is_available', true);
  } else if (params.available === 'false') {
    query = query.eq('is_available', false);
  }
  if (params.verified === 'true') {
    query = query.eq('is_verified', true);
  } else if (params.verified === 'false') {
    query = query.eq('is_verified', false);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let mapped = ((data || []) as DbDonorRow[]).map(toAdminDonor);
  if (typeof params.search === 'string' && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    mapped = mapped.filter((d) =>
      `${d.name} ${d.mobile} ${d.email} ${d.area} ${d.district} ${d.bloodGroup}`
        .toLowerCase()
        .includes(q)
    );
  }
  return mapped;
}

export async function handleSupabaseRequest(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: unknown,
  params: Record<string, unknown> = {}
): Promise<unknown> {
  const client = getClient();
  const cleanUrl = url.split('?')[0];
  const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  // ---- PUBLIC ENDPOINTS ----
  if (method === 'GET' && cleanUrl === '/stats') {
    const { data, error } = await client.rpc('get_public_stats');
    if (error) throw new Error(error.message);
    return data;
  }

  if (method === 'GET' && cleanUrl === '/donors') {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.limit) || 9));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = client
      .from('donors')
      .select('*', { count: 'exact' })
      .order('is_available', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (typeof params.district === 'string' && params.district) {
      query = query.eq('district', params.district);
    }
    if (typeof params.area === 'string' && params.area) {
      query = query.eq('area', params.area);
    }
    if (typeof params.bloodGroup === 'string' && params.bloodGroup) {
      if (params.includeCompatible === 'true' || params.includeCompatible === true) {
        const compatible = getCompatibleDonorGroups(params.bloodGroup as BloodGroup);
        query = query.in('blood_group', compatible);
      } else {
        query = query.eq('blood_group', params.bloodGroup);
      }
    }
    if (params.availableOnly === 'true' || params.availableOnly === true) {
      query = query.eq('is_available', true);
    }

    const { data, count, error } = await query;
    if (error) throw new Error(error.message);

    const mappedDonors = ((data || []) as DbDonorRow[]).map(toPublicDonor);
    if (
      typeof params.bloodGroup === 'string' &&
      params.bloodGroup &&
      (params.includeCompatible === 'true' || params.includeCompatible === true)
    ) {
      const target = params.bloodGroup;
      mappedDonors.sort((a, b) => {
        if (a.bloodGroup === target && b.bloodGroup !== target) return -1;
        if (a.bloodGroup !== target && b.bloodGroup === target) return 1;
        return 0;
      });
    }

    const total = count ?? 0;
    return {
      donors: mappedDonors,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  if (method === 'POST' && cleanUrl === '/donors') {
    const { data, error } = await client.rpc('register_public_donor', {
      p_name: payload.name,
      p_age: Number(payload.age),
      p_gender: payload.gender,
      p_blood_group: payload.bloodGroup,
      p_mobile: payload.mobile,
      p_email: payload.email || '',
      p_area: payload.area,
      p_district: payload.district,
      p_last_donation_date: payload.lastDonationDate || null,
      p_is_available: payload.isAvailable !== false,
      p_consent: payload.consent === true || payload.consent === 'true',
    });
    if (error) throw new Error(error.message);
    const created = data as Omit<PublicDonor, 'eligibility'>;
    return {
      message: 'Thank you for registering as a voluntary blood donor.',
      donor: {
        ...created,
        eligibility: computeEligibility(created.lastDonationDate),
      },
    };
  }

  if (method === 'POST' && cleanUrl === '/requests') {
    const { data, error } = await client.rpc('submit_blood_request', {
      p_receiver_name: payload.receiverName,
      p_mobile: payload.mobile,
      p_blood_group: payload.bloodGroup,
      p_units: Number(payload.units),
      p_hospital: payload.hospital,
      p_area: payload.area,
      p_district: payload.district,
      p_urgency: payload.urgency || 'Urgent',
      p_required_date: payload.requiredDate,
      p_note: payload.note || '',
      p_donor_id: payload.donorId || null,
    });
    if (error) throw new Error(error.message);
    return {
      message:
        'Your blood request has been sent to our coordination desk. Our admin team will contact matching donors shortly.',
      requestId: String(data),
      emailNotified: false,
    };
  }

  if (method === 'POST' && cleanUrl === '/contact') {
    const { data, error } = await client.rpc('submit_contact_message', {
      p_name: payload.name,
      p_email: payload.email,
      p_subject: payload.subject,
      p_message: payload.message,
    });
    if (error) throw new Error(error.message);
    return {
      message: 'Your message has been received. Our team will respond soon.',
      id: String(data),
    };
  }

  // ---- PUBLIC BLOOD CAMPS ----
  if (method === 'GET' && cleanUrl === '/camps') {
    let query = client
      .from('blood_camps')
      .select('*')
      .eq('is_active', true)
      .order('camp_date', { ascending: true });
    if (typeof params.district === 'string' && params.district) {
      query = query.eq('district', params.district);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return { camps: ((data || []) as DbCampRow[]).map(mapDbCampRow) };
  }

  // ---- SIGNED-IN USER REQUESTS & DONOR NOTIFICATIONS ----
  if (method === 'GET' && cleanUrl === '/my/requests') {
    const { data: sessionData } = await client.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) {
      throw new Error('Please sign in to view your requests.');
    }

    const [sentRes, notifRes, incomingRes, myDonorsRes] = await Promise.all([
      client
        .from('blood_requests')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false }),
      client
        .from('request_notifications')
        .select('*')
        .eq('recipient_user_id', uid)
        .order('created_at', { ascending: false }),
      client.rpc('get_donor_incoming_requests'),
      client
        .from('donors')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false }),
    ]);

    if (sentRes.error) throw new Error(sentRes.error.message);
    if (notifRes.error) throw new Error(notifRes.error.message);
    if (incomingRes.error) throw new Error(incomingRes.error.message);
    if (myDonorsRes.error) throw new Error(myDonorsRes.error.message);

    return {
      requests: ((sentRes.data || []) as DbRequestRow[]).map(mapDbRequestRow),
      notifications: ((notifRes.data || []) as DbNotificationRow[]).map(mapDbNotificationRow),
      incomingRequests: (incomingRes.data || []) as DonorIncomingRequest[],
      myDonors: ((myDonorsRes.data || []) as DbDonorRow[]).map(toPublicDonor),
    };
  }

  const myDonorMatch = cleanUrl.match(/^\/my\/donors\/([^/]+)$/);
  if (method === 'PATCH' && myDonorMatch) {
    const { data, error } = await client.rpc('update_my_donor_profile', {
      p_donor_id: myDonorMatch[1],
      p_is_available: Boolean(payload.isAvailable),
      p_last_donation_date: payload.lastDonationDate || null,
    });
    if (error) throw new Error(error.message);
    const updated = data as Omit<PublicDonor, 'eligibility'>;
    return {
      donor: {
        ...updated,
        eligibility: computeEligibility(updated.lastDonationDate),
      },
    };
  }

  const myAcceptMatch = cleanUrl.match(/^\/my\/requests\/([^/]+)\/accept$/);
  if (method === 'POST' && myAcceptMatch) {
    const { data, error } = await client.rpc('accept_blood_request', {
      p_request_id: myAcceptMatch[1],
      p_donor_id: payload.donorId || null,
      p_note: typeof payload.note === 'string' ? payload.note : '',
    });
    if (error) throw new Error(error.message);
    return { request: data as BloodRequestRecord };
  }

  const myNotifReadMatch = cleanUrl.match(/^\/my\/notifications\/([^/]+)\/read$/);
  if (method === 'PATCH' && myNotifReadMatch) {
    const { data, error } = await client
      .from('request_notifications')
      .update({ is_read: true })
      .eq('id', myNotifReadMatch[1])
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Notification not found');
    return { notification: mapDbNotificationRow(data as DbNotificationRow) };
  }

  // ---- ADMIN AUTH ENDPOINTS ----
  if (method === 'GET' && cleanUrl === '/admin/auth/status') {
    return callAdminAuthFunction('GET');
  }

  if (method === 'POST' && (cleanUrl === '/admin/auth/setup' || cleanUrl === '/admin/auth/register')) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const inviteCode = typeof payload.inviteCode === 'string' ? payload.inviteCode.trim() : '';
    await callAdminAuthFunction('POST', { name, email, password, inviteCode });

    const { data: authData, error: signInErr } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (signInErr || !authData.session || !authData.user) {
      throw new Error(signInErr?.message || 'Admin created, please sign in.');
    }
    return {
      token: authData.session.access_token,
      admin: toAdminProfile(authData.user),
    };
  }

  if (method === 'POST' && cleanUrl === '/admin/auth/login') {
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const { data: authData, error: signInErr } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (signInErr || !authData.session || !authData.user) {
      throw new Error('Invalid email or password');
    }
    if (authData.user.app_metadata?.role !== 'admin') {
      await client.auth.signOut();
      throw new Error('This account does not have coordinator privileges');
    }
    return {
      token: authData.session.access_token,
      admin: toAdminProfile(authData.user),
    };
  }

  if (method === 'GET' && cleanUrl === '/admin/me') {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new Error('Admin account not found');
    return toAdminProfile(data.user);
  }

  if (method === 'PUT' && cleanUrl === '/admin/profile') {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const { data, error } = await client.auth.updateUser({
      email,
      data: { name },
    });
    if (error || !data.user) {
      throw new Error(error?.message || 'Unable to update profile');
    }
    const { data: sessionData } = await client.auth.getSession();
    return {
      admin: toAdminProfile(data.user),
      token: sessionData.session?.access_token || '',
    };
  }

  if (method === 'PUT' && cleanUrl === '/admin/change-password') {
    const currentPassword = String(payload.currentPassword || '');
    const newPassword = String(payload.newPassword || '');
    const { data: userData } = await client.auth.getUser();
    const email = userData.user?.email;
    if (!email) throw new Error('Admin session not found');

    const { error: verifyErr } = await client.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (verifyErr) {
      throw new Error('Current password is incorrect');
    }

    const { error: updateErr } = await client.auth.updateUser({ password: newPassword });
    if (updateErr) {
      throw new Error(updateErr.message || 'Unable to update password');
    }
    return { message: 'Password updated successfully' };
  }

  // Verify active Supabase admin session for all protected /admin/* data endpoints
  if (cleanUrl.startsWith('/admin/')) {
    const { data: sessionData } = await client.auth.getSession();
    const user = sessionData.session?.user;
    if (!user || user.app_metadata?.role !== 'admin') {
      throw new Error('Admin sign-in required. Please sign in at /admin/login.');
    }
  }

  // ---- ADMIN DASHBOARD ----
  if (method === 'GET' && cleanUrl === '/admin/dashboard') {
    const [donorsRes, requestsRes, messagesRes] = await Promise.all([
      client.from('donors').select('blood_group, is_available'),
      client.from('blood_requests').select('*').order('created_at', { ascending: false }),
      client.from('contact_messages').select('id, is_read'),
    ]);

    if (donorsRes.error) throw new Error(donorsRes.error.message);
    if (requestsRes.error) throw new Error(requestsRes.error.message);
    if (messagesRes.error) throw new Error(messagesRes.error.message);

    const donors = (donorsRes.data || []) as Array<{ blood_group: BloodGroup; is_available: boolean }>;
    const requests = ((requestsRes.data || []) as DbRequestRow[]).map(mapDbRequestRow);
    const messages = (messagesRes.data || []) as Array<{ id: string; is_read: boolean }>;

    const donorsByBloodGroup = BLOOD_GROUPS.map((bg) => {
      const group = donors.filter((d) => d.blood_group === bg);
      return {
        bloodGroup: bg,
        count: group.length,
        available: group.filter((d) => d.is_available).length,
      };
    });

    const requestsByStatus = REQUEST_STATUSES.map((status) => ({
      status,
      count: requests.filter((r) => r.status === status).length,
    }));

    const dayMap = new Map<string, { requests: number; fulfilled: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      dayMap.set(d.toISOString().slice(0, 10), { requests: 0, fulfilled: 0 });
    }
    for (const req of requests) {
      const key = req.createdAt.slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) {
        bucket.requests += 1;
        if (req.status === 'Fulfilled') bucket.fulfilled += 1;
      }
    }

    const analytics: DashboardAnalytics = {
      summary: {
        totalDonors: donors.length,
        availableDonors: donors.filter((d) => d.is_available).length,
        totalRequests: requests.length,
        pendingRequests: requests.filter((r) => r.status === 'Pending').length,
        fulfilledRequests: requests.filter((r) => r.status === 'Fulfilled').length,
        unreadMessages: messages.filter((m) => !m.is_read).length,
      },
      donorsByBloodGroup,
      requestsByStatus,
      requestsOverTime: Array.from(dayMap.entries()).map(([date, counts]) => ({
        date: date.slice(5),
        requests: counts.requests,
        fulfilled: counts.fulfilled,
      })),
      recentRequests: requests.slice(0, 6),
    };
    return analytics;
  }

  // ---- ADMIN REQUESTS ----
  if (method === 'GET' && cleanUrl === '/admin/requests') {
    let query = client.from('blood_requests').select('*').order('created_at', { ascending: false });
    if (typeof params.status === 'string' && params.status) query = query.eq('status', params.status);
    if (typeof params.urgency === 'string' && params.urgency) query = query.eq('urgency', params.urgency);
    if (typeof params.bloodGroup === 'string' && params.bloodGroup) query = query.eq('blood_group', params.bloodGroup);

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let mapped = ((data || []) as DbRequestRow[]).map(mapDbRequestRow);
    if (typeof params.search === 'string' && params.search.trim()) {
      const q = params.search.trim().toLowerCase();
      mapped = mapped.filter((r) =>
        `${r.receiverName} ${r.mobile} ${r.hospital} ${r.area} ${r.district} ${r.bloodGroup}`
          .toLowerCase()
          .includes(q)
      );
    }
    return { requests: mapped };
  }

  const matchesMatch = cleanUrl.match(/^\/admin\/requests\/([^/]+)\/matches$/);
  if (method === 'GET' && matchesMatch) {
    const reqId = matchesMatch[1];
    const { data: reqRow, error: reqErr } = await client
      .from('blood_requests')
      .select('*')
      .eq('id', reqId)
      .maybeSingle();
    if (reqErr) throw new Error(reqErr.message);
    if (!reqRow) throw new Error('Blood request not found');

    const request = mapDbRequestRow(reqRow as DbRequestRow);
    const compatibleGroups = getCompatibleDonorGroups(request.bloodGroup);
    const { data: allDistrictDonors, error: dErr } = await client
      .from('donors')
      .select('*, donor_contacts(mobile, email)')
      .eq('district', request.district)
      .eq('is_available', true)
      .in('blood_group', compatibleGroups)
      .order('created_at', { ascending: false });
    if (dErr) throw new Error(dErr.message);

    const eligible = ((allDistrictDonors || []) as DbDonorRow[])
      .map(toAdminDonor)
      .filter((d) => d.eligibility.isEligible);
    const targetArea = request.area.trim().toLowerCase();
    const exactMatches = eligible.filter((d) => d.bloodGroup === request.bloodGroup);
    const compatibleOnly = eligible.filter((d) => d.bloodGroup !== request.bloodGroup);

    return {
      request,
      matchingDonors: exactMatches.filter((d) => d.area.trim().toLowerCase() === targetArea),
      districtFallbackDonors: exactMatches.filter(
        (d) => d.area.trim().toLowerCase() !== targetArea
      ),
      compatibleDonors: compatibleOnly,
    };
  }

  const reqAcceptMatch = cleanUrl.match(/^\/admin\/requests\/([^/]+)\/accept$/);
  if (method === 'POST' && reqAcceptMatch) {
    const { data, error } = await client.rpc('accept_blood_request', {
      p_request_id: reqAcceptMatch[1],
      p_donor_id: payload.donorId || null,
      p_note: typeof payload.note === 'string' ? payload.note : '',
    });
    if (error) throw new Error(error.message);
    return { request: data as BloodRequestRecord };
  }

  const reqStatusMatch = cleanUrl.match(/^\/admin\/requests\/([^/]+)\/status$/);
  if (method === 'PATCH' && reqStatusMatch) {
    const { data, error } = await client
      .from('blood_requests')
      .update({ status: payload.status })
      .eq('id', reqStatusMatch[1])
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Blood request not found (it may have been deleted).');
    return { request: mapDbRequestRow(data as DbRequestRow) };
  }

  const reqDeleteMatch = cleanUrl.match(/^\/admin\/requests\/([^/]+)$/);
  if (method === 'DELETE' && reqDeleteMatch) {
    const { error } = await client.from('blood_requests').delete().eq('id', reqDeleteMatch[1]);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  // ---- ADMIN DONORS ----
  if (method === 'GET' && cleanUrl === '/admin/donors') {
    const donors = await fetchAdminDonors(params);
    return { donors };
  }

  if (method === 'GET' && cleanUrl === '/admin/donors/export/csv') {
    const donors = await fetchAdminDonors(params);
    const headers = [
      'Name',
      'Age',
      'Gender',
      'Blood Group',
      'Mobile',
      'Email',
      'Area',
      'District',
      'Last Donation Date',
      'Eligibility',
      'Available',
      'Verified',
    ];
    const rows = donors.map((d) =>
      [
        d.name,
        d.age,
        d.gender,
        d.bloodGroup,
        d.mobile,
        d.email,
        d.area,
        d.district,
        d.lastDonationDate ? d.lastDonationDate.slice(0, 10) : 'Never',
        d.eligibility.label,
        d.isAvailable ? 'Yes' : 'No',
        d.isVerified ? 'Yes' : 'No',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
    return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  }

  if (method === 'POST' && cleanUrl === '/admin/donors') {
    const mobile = String(payload.mobile || '').trim();
    const { data: donorRow, error: donorErr } = await client
      .from('donors')
      .insert({
        name: String(payload.name || '').trim(),
        age: Number(payload.age),
        gender: payload.gender,
        blood_group: payload.bloodGroup,
        masked_mobile: maskMobileNumber(mobile),
        area: String(payload.area || '').trim(),
        district: String(payload.district || '').trim(),
        last_donation_date: payload.lastDonationDate || null,
        is_available: payload.isAvailable !== false,
        is_verified: Boolean(payload.isVerified),
      })
      .select('*')
      .maybeSingle();
    if (donorErr || !donorRow) throw new Error(donorErr?.message || 'Unable to create donor');

    const email = String(payload.email || '').trim().toLowerCase();
    const { error: contactErr } = await client
      .from('donor_contacts')
      .insert({ donor_id: donorRow.id, mobile, email });
    if (contactErr) throw new Error(contactErr.message);

    return {
      donor: toAdminDonor({ ...(donorRow as DbDonorRow), donor_contacts: { mobile, email } }),
    };
  }

  const donorIdMatch = cleanUrl.match(/^\/admin\/donors\/([^/]+)$/);
  if (method === 'PUT' && donorIdMatch) {
    const donorId = donorIdMatch[1];
    const donorPatch: Record<string, unknown> = {};
    if ('name' in payload) donorPatch.name = String(payload.name || '').trim();
    if ('age' in payload) donorPatch.age = Number(payload.age);
    if ('gender' in payload) donorPatch.gender = payload.gender;
    if ('bloodGroup' in payload) donorPatch.blood_group = payload.bloodGroup;
    if ('mobile' in payload) donorPatch.masked_mobile = maskMobileNumber(String(payload.mobile || ''));
    if ('area' in payload) donorPatch.area = String(payload.area || '').trim();
    if ('district' in payload) donorPatch.district = String(payload.district || '').trim();
    if ('lastDonationDate' in payload) donorPatch.last_donation_date = payload.lastDonationDate || null;
    if ('isAvailable' in payload) donorPatch.is_available = Boolean(payload.isAvailable);
    if ('isVerified' in payload) donorPatch.is_verified = Boolean(payload.isVerified);

    if (Object.keys(donorPatch).length > 0) {
      const { error: upErr } = await client.from('donors').update(donorPatch).eq('id', donorId);
      if (upErr) throw new Error(upErr.message);
    }

    const contactPatch: Record<string, unknown> = {};
    if ('mobile' in payload) contactPatch.mobile = String(payload.mobile || '').trim();
    if ('email' in payload) contactPatch.email = String(payload.email || '').trim().toLowerCase();
    if (Object.keys(contactPatch).length > 0) {
      const { error: cErr } = await client
        .from('donor_contacts')
        .update(contactPatch)
        .eq('donor_id', donorId);
      if (cErr) throw new Error(cErr.message);
    }

    const { data: full, error: fetchErr } = await client
      .from('donors')
      .select('*, donor_contacts(mobile, email)')
      .eq('id', donorId)
      .maybeSingle();
    if (fetchErr) throw new Error(fetchErr.message);
    if (!full) throw new Error('Donor not found');
    return { donor: toAdminDonor(full as DbDonorRow) };
  }

  if (method === 'DELETE' && donorIdMatch) {
    const { error } = await client.from('donors').delete().eq('id', donorIdMatch[1]);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  // ---- ADMIN MESSAGES ----
  if (method === 'GET' && cleanUrl === '/admin/messages') {
    const { data, error } = await client
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { messages: ((data || []) as DbMessageRow[]).map(mapDbMessageRow) };
  }

  const msgReadMatch = cleanUrl.match(/^\/admin\/messages\/([^/]+)\/read$/);
  if (method === 'PATCH' && msgReadMatch) {
    const { data, error } = await client
      .from('contact_messages')
      .update({ is_read: Boolean(payload.isRead) })
      .eq('id', msgReadMatch[1])
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Message not found');
    return { message: mapDbMessageRow(data as DbMessageRow) };
  }

  const msgDeleteMatch = cleanUrl.match(/^\/admin\/messages\/([^/]+)$/);
  if (method === 'DELETE' && msgDeleteMatch) {
    const { error } = await client.from('contact_messages').delete().eq('id', msgDeleteMatch[1]);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  // ---- ADMIN CAMPS MANAGEMENT ----
  if (method === 'GET' && cleanUrl === '/admin/camps') {
    const { data, error } = await client
      .from('blood_camps')
      .select('*')
      .order('camp_date', { ascending: true });
    if (error) throw new Error(error.message);
    return { camps: ((data || []) as DbCampRow[]).map(mapDbCampRow) };
  }

  if (method === 'POST' && cleanUrl === '/admin/camps') {
    const { data, error } = await client
      .from('blood_camps')
      .insert({
        title: String(payload.title || '').trim(),
        organizer: String(payload.organizer || '').trim(),
        venue: String(payload.venue || '').trim(),
        area: String(payload.area || '').trim(),
        district: String(payload.district || '').trim(),
        camp_date: payload.campDate,
        time_slot: String(payload.timeSlot || '9:00 AM - 2:00 PM').trim(),
        contact_mobile: String(payload.contactMobile || '').trim(),
        is_active: payload.isActive !== false,
      })
      .select('*')
      .maybeSingle();
    if (error || !data) throw new Error(error?.message || 'Unable to create blood camp');
    return { camp: mapDbCampRow(data as DbCampRow) };
  }

  const campIdMatch = cleanUrl.match(/^\/admin\/camps\/([^/]+)$/);
  if (method === 'PATCH' && campIdMatch) {
    const patch: Record<string, unknown> = {};
    if ('isActive' in payload) patch.is_active = Boolean(payload.isActive);
    if ('title' in payload) patch.title = String(payload.title || '').trim();
    const { data, error } = await client
      .from('blood_camps')
      .update(patch)
      .eq('id', campIdMatch[1])
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Blood camp not found');
    return { camp: mapDbCampRow(data as DbCampRow) };
  }

  if (method === 'DELETE' && campIdMatch) {
    const { error } = await client.from('blood_camps').delete().eq('id', campIdMatch[1]);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  throw new Error(`Unsupported route: ${method} ${cleanUrl}`);
}
