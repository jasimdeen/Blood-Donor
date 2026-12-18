import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Check,
  CheckCircle2,
  Droplets,
  LogOut,
  RefreshCw,
  Share2,
  UserCheck,
} from 'lucide-react';
import {
  formatShortDate,
  type BloodRequestRecord,
  type DonorIncomingRequest,
  type PublicDonor,
  type RequestNotificationRecord,
} from '../../../shared/types.ts';
import { DonorIdCard } from '../../components/DonorIdCard.tsx';
import { UserAuthModal } from '../../components/UserAuthModal.tsx';
import { api, extractApiError } from '../../services/api.ts';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient.ts';
import { mapDbNotificationRow } from '../../services/supabaseApi.ts';
import { getCurrentUserEmail, hasAuthenticatedUser } from '../../services/userAuth.ts';
import { buildEmergencyWhatsAppUrl } from '../../utils/share.ts';

interface MyRequestsResponse {
  requests: BloodRequestRecord[];
  notifications: RequestNotificationRecord[];
  incomingRequests: DonorIncomingRequest[];
  myDonors: PublicDonor[];
}

export function MyRequestsPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [requests, setRequests] = useState<BloodRequestRecord[]>([]);
  const [notifications, setNotifications] = useState<RequestNotificationRecord[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<DonorIncomingRequest[]>([]);
  const [myDonors, setMyDonors] = useState<PublicDonor[]>([]);
  const [donorDates, setDonorDates] = useState<Record<string, string>>({});
  const [donorAvail, setDonorAvail] = useState<Record<string, boolean>>({});
  const [savingDonorId, setSavingDonorId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [donorNotes, setDonorNotes] = useState<Record<string, string>>({});
  const [actionMessage, setActionMessage] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<MyRequestsResponse>('/my/requests');
      setRequests(data.requests || []);
      setNotifications(data.notifications || []);
      setIncomingRequests(data.incomingRequests || []);
      const nextDonors = data.myDonors || [];
      setMyDonors(nextDonors);
      const nextDates: Record<string, string> = {};
      const nextAvail: Record<string, boolean> = {};
      for (const d of nextDonors) {
        nextDates[d._id] = d.lastDonationDate ? d.lastDonationDate.slice(0, 10) : '';
        nextAvail[d._id] = d.isAvailable;
      }
      setDonorDates(nextDates);
      setDonorAvail(nextAvail);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your blood requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const syncSessionAndLoad = useCallback(async () => {
    setCheckingAuth(true);
    const ok = await hasAuthenticatedUser();
    setSignedIn(ok);
    if (ok) {
      setUserEmail(await getCurrentUserEmail());
      await loadData();
    } else {
      setUserEmail(null);
      setRequests([]);
      setNotifications([]);
      setIncomingRequests([]);
      setMyDonors([]);
    }
    setCheckingAuth(false);
  }, [loadData]);

  useEffect(() => {
    void syncSessionAndLoad();
  }, [syncSessionAndLoad]);

  // Real-time donor acceptance notifications for the signed-in request sender
  useEffect(() => {
    if (!signedIn || !isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let channel: ReturnType<typeof client.channel> | null = null;

    client.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (!uid) return;
      channel = client
        .channel(`my-request-notifications-${uid}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'request_notifications',
            filter: `recipient_user_id=eq.${uid}`,
          },
          (payload) => {
            const incoming = mapDbNotificationRow(
              payload.new as Parameters<typeof mapDbNotificationRow>[0]
            );
            setNotifications((prev) =>
              prev.some((n) => n._id === incoming._id) ? prev : [incoming, ...prev]
            );
            void loadData();
          }
        )
        .subscribe();
    });

    return () => {
      if (channel) {
        void client.removeChannel(channel);
      }
    };
  }, [signedIn, loadData]);

  async function handleAcceptIncoming(req: DonorIncomingRequest) {
    setAcceptingId(req._id);
    setError('');
    setActionMessage('');
    try {
      await api.post(`/my/requests/${req._id}/accept`, {
        donorId: req.myDonorId,
        note: (donorNotes[req._id] || '').trim(),
      });
      setActionMessage(
        `Accepted request for ${req.receiverName}. A confirmation message has been sent to the requester.`
      );
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Could not accept this blood request.'));
    } finally {
      setAcceptingId(null);
    }
  }

  async function handleMarkRead(id: string) {
    try {
      const { data } = await api.patch<{ notification: RequestNotificationRecord }>(
        `/my/notifications/${id}/read`
      );
      setNotifications((prev) => prev.map((n) => (n._id === id ? data.notification : n)));
    } catch {
      // Non-blocking
    }
  }

  async function handleSaveMyDonor(donor: PublicDonor) {
    setSavingDonorId(donor._id);
    setError('');
    setActionMessage('');
    try {
      const nextAvail = donorAvail[donor._id] ?? donor.isAvailable;
      const nextDate = donorDates[donor._id] || null;
      const { data } = await api.patch<{ donor: PublicDonor }>(`/my/donors/${donor._id}`, {
        isAvailable: nextAvail,
        lastDonationDate: nextDate,
      });
      setMyDonors((prev) => prev.map((d) => (d._id === donor._id ? data.donor : d)));
      setActionMessage(`Updated donor availability and last donation date for ${donor.name}.`);
    } catch (err) {
      setError(extractApiError(err, 'Could not update your donor profile.'));
    } finally {
      setSavingDonorId(null);
    }
  }

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSignedIn(false);
    setUserEmail(null);
    setRequests([]);
    setNotifications([]);
    setIncomingRequests([]);
    setMyDonors([]);
  }

  if (checkingAuth) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-600">
          <div className="w-4 h-4 border-2 border-red-700 border-t-transparent rounded-full animate-spin" />
          <span>Loading your requests...</span>
        </div>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 mx-auto flex items-center justify-center">
            <Droplets className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            My Blood Requests &amp; Updates
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-lg mx-auto">
            Sign in or create an account to view blood requests you sent, read live messages when a
            donor accepts your request, or accept incoming requests as a registered donor.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="px-6 py-3 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Sign In / Create Account
            </button>
            <Link
              to="/request-blood"
              className="px-5 py-3 min-h-[44px] bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium rounded-lg transition-colors"
            >
              Send a Blood Request
            </Link>
          </div>
        </div>

        {showAuthModal && (
          <UserAuthModal
            isOpen
            actionLabel="view your blood requests and messages"
            onClose={() => setShowAuthModal(false)}
            onAuthenticated={() => {
              setShowAuthModal(false);
              void syncSessionAndLoad();
            }}
          />
        )}
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">
            My Requests
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Signed in as <span className="font-medium text-zinc-900">{userEmail || 'User'}</span>
            {unreadCount > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {unreadCount} new donor message{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-50 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-red-700 bg-white border border-zinc-300 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Donor Acceptance Notifications */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-emerald-700" />
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Donor Acceptance Messages ({notifications.length})
          </h2>
        </div>

        {notifications.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
            No donor acceptance messages yet. When a donor or coordinator accepts your blood request,
            their confirmation message appears here immediately.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  n.isRead
                    ? 'bg-white border-zinc-200'
                    : 'bg-emerald-50/70 border-emerald-300'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                      <UserCheck className="w-3.5 h-3.5" />
                      {n.title}
                    </span>
                    <span className="text-xs font-mono text-zinc-500">
                      {formatShortDate(n.createdAt)}
                    </span>
                    {!n.isRead && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-700 text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-zinc-900 font-medium leading-relaxed">{n.message}</p>
                  {n.donorMaskedMobile && (
                    <p className="text-xs text-zinc-600">
                      Donor Contact Reference:{' '}
                      <span className="font-mono font-semibold text-zinc-900">
                        {n.donorMaskedMobile}
                      </span>{' '}
                      (Coordinator will connect you directly)
                    </p>
                  )}
                </div>

                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(n._id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Donor Profiles & Digital ID Card */}
      {myDonors.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-zinc-950">
              My Donor Profile &amp; Digital ID Card ({myDonors.length})
            </h2>
            <Link
              to="/become-donor"
              className="text-xs font-semibold text-red-700 hover:text-red-800"
            >
              + Add Another Profile
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {myDonors.map((d) => {
              const currentAvail = donorAvail[d._id] ?? d.isAvailable;
              const currentDate =
                donorDates[d._id] ?? (d.lastDonationDate ? d.lastDonationDate.slice(0, 10) : '');
              return (
                <div
                  key={d._id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
                    <div>
                      <p className="font-display text-base font-bold text-zinc-950">
                        {d.name} · {d.bloodGroup}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {d.area}, {d.district} · {d.eligibility.label}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-300 bg-zinc-50 text-xs font-semibold text-zinc-800 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={currentAvail}
                        onChange={(e) =>
                          setDonorAvail((prev) => ({ ...prev, [d._id]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-red-700 rounded"
                      />
                      <span>{currentAvail ? 'Available for Calls' : 'Unavailable'}</span>
                    </label>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Last Donation Date
                      </label>
                      <input
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        value={currentDate}
                        onChange={(e) =>
                          setDonorDates((prev) => ({ ...prev, [d._id]: e.target.value }))
                        }
                        className="w-full px-3 py-2 min-h-[40px] text-xs rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingDonorId === d._id}
                      onClick={() => void handleSaveMyDonor(d)}
                      className="px-4 py-2 min-h-[40px] bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      {savingDonorId === d._id ? 'Saving...' : 'Save Availability'}
                    </button>
                  </div>

                  <DonorIdCard donor={d} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sent Blood Requests */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Sent Blood Requests ({requests.length})
          </h2>
          <Link
            to="/request-blood"
            className="text-xs font-semibold text-red-700 hover:text-red-800"
          >
            + New Blood Request
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
            You have not submitted any blood requests under this account yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map((req) => (
              <div
                key={req._id}
                className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-zinc-950">
                      {req.receiverName}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {req.hospital} · {req.area}, {req.district}
                    </p>
                  </div>
                  <span className="font-display text-lg font-bold text-red-700 shrink-0">
                    {req.bloodGroup}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2.5 py-1 rounded-full font-semibold ${
                      req.status === 'Fulfilled'
                        ? 'bg-green-50 text-green-800 border border-green-200'
                        : req.status === 'Contacted'
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : req.status === 'Rejected'
                            ? 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {req.status}
                  </span>
                  <span className="font-mono text-zinc-600">
                    {req.units} unit{req.units > 1 ? 's' : ''} · {req.urgency} · Need by{' '}
                    {formatShortDate(req.requiredDate)}
                  </span>
                </div>

                {req.acceptedDonorName ? (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <span className="font-semibold">
                      Accepted by donor {req.acceptedDonorName}
                    </span>
                    {req.donorResponseNote ? ` — "${req.donorResponseNote}"` : ''}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">
                    Awaiting donor acceptance / coordinator confirmation.
                  </p>
                )}

                <div className="pt-1 flex items-center justify-end">
                  <a
                    href={buildEmergencyWhatsAppUrl({
                      bloodGroup: req.bloodGroup,
                      units: req.units,
                      receiverName: req.receiverName,
                      hospital: req.hospital,
                      area: req.area,
                      district: req.district,
                      urgency: req.urgency,
                      requiredDate: req.requiredDate,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Incoming Requests for Registered Donor */}
      {incomingRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Requests Matching Your Donor Profile ({incomingRequests.length})
          </h2>
          <p className="text-xs text-zinc-600">
            Accepting a request immediately notifies the patient requester in their My Requests
            page.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {incomingRequests.map((req) => {
              const alreadyAcceptedByMe = Boolean(
                req.acceptedDonorName && req.donorId === req.myDonorId
              );
              return (
                <div
                  key={req._id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-zinc-950">
                        {req.receiverName}
                      </h3>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {req.hospital} · {req.area}, {req.district}
                      </p>
                    </div>
                    <span className="font-display text-lg font-bold text-red-700 shrink-0">
                      {req.bloodGroup}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-zinc-600">
                    {req.units} unit{req.units > 1 ? 's' : ''} · {req.urgency} · Required{' '}
                    {formatShortDate(req.requiredDate)}
                  </p>

                  {req.note && <p className="text-xs text-zinc-600">{req.note}</p>}

                  {alreadyAcceptedByMe ? (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>You accepted this request ({req.acceptedDonorName})</span>
                    </div>
                  ) : req.acceptedDonorName ? (
                    <p className="text-xs text-zinc-500">
                      Already accepted by {req.acceptedDonorName}.
                    </p>
                  ) : (
                    <div className="pt-1 space-y-2">
                      <input
                        type="text"
                        maxLength={200}
                        value={donorNotes[req._id] || ''}
                        onChange={(e) =>
                          setDonorNotes((prev) => ({ ...prev, [req._id]: e.target.value }))
                        }
                        placeholder="Optional message to requester (e.g. Available by 5 PM)"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                      />
                      <button
                        type="button"
                        disabled={acceptingId === req._id}
                        onClick={() => void handleAcceptIncoming(req)}
                        className="w-full py-2.5 min-h-[40px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        {acceptingId === req._id ? 'Sending Acceptance...' : 'Accept Request'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
