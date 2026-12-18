import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, PhoneCall, Search, Share2, Trash2, X } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BLOOD_GROUP_LABELS,
  REQUEST_STATUSES,
  URGENCY_LEVELS,
  type RequestStatus,
} from '../../../shared/constants.ts';
import {
  formatShortDate,
  type AdminDonor,
  type BloodRequestRecord,
} from '../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api, extractApiError } from '../../services/api.ts';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient.ts';
import { buildEmergencyWhatsAppUrl } from '../../utils/share.ts';

interface RequestMatchPayload {
  request: BloodRequestRecord;
  matchingDonors: AdminDonor[];
  districtFallbackDonors: AdminDonor[];
  compatibleDonors: AdminDonor[];
}

export function AdminRequestsPage() {
  const { liveRequests } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('');

  const [requests, setRequests] = useState<BloodRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [inspecting, setInspecting] = useState<RequestMatchPayload | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);
  const [acceptingDonorId, setAcceptingDonorId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get<{ requests: BloodRequestRecord[] }>('/admin/requests', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          urgency: urgencyFilter || undefined,
          bloodGroup: bloodGroupFilter || undefined,
        },
      });
      setRequests(data.requests);
    } catch (err) {
      setError(extractApiError(err, 'Could not load blood requests.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, urgencyFilter, bloodGroupFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    if (liveRequests.length > 0) {
      loadRequests();
    }
  }, [liveRequests.length, loadRequests]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    const channel = client
      .channel('admin-requests-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blood_requests' },
        () => {
          void loadRequests();
        }
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [loadRequests]);

  const openInspect = useCallback(async (requestId: string) => {
    setLoadingInspect(true);
    try {
      const { data } = await api.get<RequestMatchPayload>(`/admin/requests/${requestId}/matches`);
      setInspecting(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load request details.'));
    } finally {
      setLoadingInspect(false);
    }
  }, []);

  // Support deep link from live Socket.io notification toast (?inspect=req_id)
  useEffect(() => {
    const inspectId = searchParams.get('inspect');
    if (inspectId) {
      openInspect(inspectId);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openInspect]);

  async function handleStatusChange(id: string, nextStatus: RequestStatus) {
    try {
      const { data } = await api.patch<{ request: BloodRequestRecord }>(
        `/admin/requests/${id}/status`,
        { status: nextStatus }
      );
      setRequests((prev) => prev.map((r) => (r._id === id ? data.request : r)));
      setInspecting((prev) => (prev && prev.request._id === id ? { ...prev, request: data.request } : prev));
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update status.');
      setError(msg);
      if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('coerce')) {
        void loadRequests();
      }
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/admin/requests/${id}`);
      setRequests((prev) => prev.filter((r) => r._id !== id));
      if (inspecting?.request._id === id) setInspecting(null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete request.'));
    }
  }

  async function handleAcceptDonor(requestId: string, donorId: string) {
    setAcceptingDonorId(donorId);
    setError('');
    try {
      const { data } = await api.post<{ request: BloodRequestRecord }>(
        `/admin/requests/${requestId}/accept`,
        { donorId }
      );
      setRequests((prev) => prev.map((r) => (r._id === requestId ? data.request : r)));
      setInspecting((prev) => (prev ? { ...prev, request: data.request } : null));
    } catch (err) {
      setError(extractApiError(err, 'Could not mark donor accepted.'));
    } finally {
      setAcceptingDonorId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
          Blood Requests Management
        </h1>
        <p className="text-sm text-zinc-600 mt-0.5">
          Review incoming requests, inspect eligible matching donors with full contact numbers, and
          update fulfillment status.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, hospital, town, mobile..."
            className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Statuses</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Urgencies</option>
          {URGENCY_LEVELS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <select
          value={bloodGroupFilter}
          onChange={(e) => setBloodGroupFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {BLOOD_GROUP_LABELS[bg]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3 px-4">Receiver &amp; Phone</th>
                <th className="py-3 px-4">Blood / Units</th>
                <th className="py-3 px-4">Hospital &amp; Town</th>
                <th className="py-3 px-4">Urgency</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-zinc-500">
                    Loading requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-zinc-500">
                    No blood requests match your filters.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req._id} className="hover:bg-zinc-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-zinc-950">{req.receiverName}</p>
                      <a
                        href={`tel:${req.mobile}`}
                        className="text-xs font-mono tabular-nums text-zinc-600 hover:text-red-700"
                      >
                        {req.mobile}
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-display font-bold text-red-700">{req.bloodGroup}</span>
                      <span className="text-xs font-mono text-zinc-500 ml-1.5">
                        {req.units} unit{req.units > 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-zinc-900 max-w-xs truncate">{req.hospital}</p>
                      <p className="text-xs text-zinc-500">
                        {req.area}, {req.district} · Needed {formatShortDate(req.requiredDate)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          req.urgency === 'Critical'
                            ? 'text-red-700'
                            : req.urgency === 'Urgent'
                              ? 'text-amber-700'
                              : 'text-zinc-600'
                        }
                      >
                        {req.urgency}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Status for ${req.receiverName}`}
                        value={req.status}
                        onChange={(e) =>
                          handleStatusChange(req._id, e.target.value as RequestStatus)
                        }
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openInspect(req._id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Match Donors
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(req._id)}
                          aria-label={`Delete request from ${req.receiverName}`}
                          className="p-1.5 text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Details & Matching Donors Modal */}
      {(inspecting || loadingInspect) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {loadingInspect || !inspecting ? (
              <div className="p-10 text-center text-sm text-zinc-600">
                Loading matching eligible donors...
              </div>
            ) : (
              <>
                <div className="sticky top-0 bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-zinc-950">
                      {inspecting.request.bloodGroup} Request — {inspecting.request.receiverName}
                    </h2>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {inspecting.request.urgency} · {inspecting.request.units} unit(s) ·{' '}
                      {inspecting.request.area}, {inspecting.request.district}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspecting(null)}
                    aria-label="Close details"
                    className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  {/* Full Request Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-sm">
                    <div>
                      <p className="text-xs text-zinc-500">Receiver Mobile (Full)</p>
                      <a
                        href={`tel:${inspecting.request.mobile}`}
                        className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-semibold text-red-700 hover:underline"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        {inspecting.request.mobile}
                      </a>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Hospital</p>
                      <p className="mt-0.5 font-medium text-zinc-950">
                        {inspecting.request.hospital}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Required Date</p>
                      <p className="mt-0.5 font-mono text-zinc-900">
                        {formatShortDate(inspecting.request.requiredDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Update Status</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {REQUEST_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleStatusChange(inspecting.request._id, st)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                              inspecting.request.status === st
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    {inspecting.request.note && (
                      <div className="sm:col-span-2 pt-2 border-t border-zinc-200">
                        <p className="text-xs text-zinc-500">Note</p>
                        <p className="mt-0.5 text-zinc-800">{inspecting.request.note}</p>
                      </div>
                    )}
                    <div className="sm:col-span-2 pt-2 border-t border-zinc-200 flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-500">Coordinate via WhatsApp Broadcast</span>
                      <a
                        href={buildEmergencyWhatsAppUrl({
                          bloodGroup: inspecting.request.bloodGroup,
                          units: inspecting.request.units,
                          receiverName: inspecting.request.receiverName,
                          hospital: inspecting.request.hospital,
                          area: inspecting.request.area,
                          district: inspecting.request.district,
                          urgency: inspecting.request.urgency,
                          requiredDate: inspecting.request.requiredDate,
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

                  {/* Exact Area Matching Donors */}
                  <div className="space-y-3">
                    <h3 className="font-display text-base font-bold text-zinc-950">
                      Matching Eligible Donors in {inspecting.request.area} (
                      {inspecting.matchingDonors.length})
                    </h3>
                    {inspecting.matchingDonors.length === 0 ? (
                      <p className="text-sm text-zinc-500">
                        No available eligible {inspecting.request.bloodGroup} donors directly in{' '}
                        {inspecting.request.area}. Check district matches below.
                      </p>
                    ) : (
                      <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl">
                        {inspecting.matchingDonors.map((d) => (
                          <div
                            key={d._id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-semibold text-zinc-950">
                                {d.name} · {d.bloodGroup}
                                {d.isVerified ? ' · Verified' : ''}
                              </p>
                              <p className="text-xs text-zinc-600 mt-0.5">
                                {d.area}, {d.district} · {d.eligibility.label}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={acceptingDonorId === d._id}
                                onClick={() => void handleAcceptDonor(inspecting.request._id, d._id)}
                                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                {inspecting.request.donorId === d._id &&
                                inspecting.request.acceptedDonorName
                                  ? 'Accepted'
                                  : acceptingDonorId === d._id
                                    ? 'Notifying...'
                                    : 'Accept & Notify'}
                              </button>
                              <a
                                href={`tel:${d.mobile}`}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-mono text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                {d.mobile}
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* District Fallback Eligible Donors */}
                  {inspecting.districtFallbackDonors.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-bold text-zinc-950">
                        Other Eligible {inspecting.request.bloodGroup} Donors in{' '}
                        {inspecting.request.district} District (
                        {inspecting.districtFallbackDonors.length})
                      </h3>
                      <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl">
                        {inspecting.districtFallbackDonors.map((d) => (
                          <div
                            key={d._id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-semibold text-zinc-950">
                                {d.name} · {d.bloodGroup}
                              </p>
                              <p className="text-xs text-zinc-600 mt-0.5">
                                {d.area}, {d.district} · {d.eligibility.label}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={acceptingDonorId === d._id}
                                onClick={() => void handleAcceptDonor(inspecting.request._id, d._id)}
                                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                {inspecting.request.donorId === d._id &&
                                inspecting.request.acceptedDonorName
                                  ? 'Accepted'
                                  : acceptingDonorId === d._id
                                    ? 'Notifying...'
                                    : 'Accept & Notify'}
                              </button>
                              <a
                                href={`tel:${d.mobile}`}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-mono text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                {d.mobile}
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Compatible Group Eligible Donors */}
                  {inspecting.compatibleDonors && inspecting.compatibleDonors.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-bold text-zinc-950">
                        Compatible Blood Group Donors in {inspecting.request.district} (
                        {inspecting.compatibleDonors.length})
                      </h3>
                      <div className="divide-y divide-zinc-200 border border-emerald-200 bg-emerald-50/30 rounded-xl">
                        {inspecting.compatibleDonors.map((d) => (
                          <div
                            key={d._id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-semibold text-zinc-950">
                                {d.name}{' '}
                                <span className="ml-1 px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800">
                                  {d.bloodGroup} Compatible
                                </span>
                              </p>
                              <p className="text-xs text-zinc-600 mt-0.5">
                                {d.area}, {d.district} · {d.eligibility.label}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={acceptingDonorId === d._id}
                                onClick={() => void handleAcceptDonor(inspecting.request._id, d._id)}
                                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                {inspecting.request.donorId === d._id &&
                                inspecting.request.acceptedDonorName
                                  ? 'Accepted'
                                  : acceptingDonorId === d._id
                                    ? 'Notifying...'
                                    : 'Accept & Notify'}
                              </button>
                              <a
                                href={`tel:${d.mobile}`}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-mono text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                {d.mobile}
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
