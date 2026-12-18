import React, { useState } from 'react';
import { CheckCircle2, Share2, X } from 'lucide-react';
import { URGENCY_LEVELS, type UrgencyLevel } from '../../shared/constants.ts';
import type { PublicDonor } from '../../shared/types.ts';
import { api, extractApiError } from '../services/api.ts';
import { hasAuthenticatedUser } from '../services/userAuth.ts';
import { buildEmergencyWhatsAppUrl } from '../utils/share.ts';
import { UserAuthModal } from './UserAuthModal.tsx';

interface RequestBloodModalProps {
  donor: PublicDonor;
  onClose: () => void;
}

export function RequestBloodModal({ donor, onClose }: RequestBloodModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [receiverName, setReceiverName] = useState('');
  const [mobile, setMobile] = useState('');
  const [units, setUnits] = useState(1);
  const [hospital, setHospital] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Urgent');
  const [requiredDate, setRequiredDate] = useState(today);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  async function executeSubmit() {
    setSubmitting(true);
    try {
      const { data } = await api.post('/requests', {
        receiverName: receiverName.trim(),
        mobile: mobile.trim(),
        bloodGroup: donor.bloodGroup,
        units: Number(units),
        hospital: hospital.trim(),
        area: donor.area,
        district: donor.district,
        urgency,
        requiredDate,
        note: note.trim()
          ? `${note.trim()} (Requested via donor listing: ${donor.name})`
          : `Requested via donor listing: ${donor.name} (${donor.area})`,
        donorId: donor._id,
      });
      setSubmittedId(data.requestId || 'submitted');
    } catch (err) {
      const msg = extractApiError(err, 'Could not send request. Please try again.');
      if (msg.toLowerCase().includes('permission denied')) {
        setShowAuthModal(true);
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    const signedIn = await hasAuthenticatedUser();
    if (!signedIn) {
      setShowAuthModal(true);
      return;
    }

    await executeSubmit();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-request-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-zinc-200 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 id="modal-request-title" className="text-lg font-bold text-zinc-950">
              Send Blood Request
            </h2>
            <p className="text-xs text-zinc-600 mt-0.5">
              {donor.bloodGroup} · {donor.area}, {donor.district} · Admin will contact {donor.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {submittedId ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-green-50 text-green-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-zinc-950">Request Sent to Coordination Desk</h3>
                <p className="text-sm text-zinc-600 max-w-sm mx-auto leading-relaxed">
                  Our regional admin has received your {donor.bloodGroup} request for {donor.area}.
                  We will verify donor availability and call you on{' '}
                  <span className="font-mono font-medium text-zinc-900">{mobile}</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href={buildEmergencyWhatsAppUrl({
                    bloodGroup: donor.bloodGroup,
                    units: Number(units),
                    receiverName: receiverName.trim(),
                    hospital: hospital.trim(),
                    area: donor.area,
                    district: donor.district,
                    urgency,
                    requiredDate,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Share on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 leading-relaxed">
                For donor safety, mobile numbers are not publicly visible. Submitting this form alerts
                our coordinator immediately to connect you with verified donors in {donor.area}.
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                    Patient / Receiver Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="e.g. Suresh Kumar"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                    Your Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Hospital Name &amp; Ward *
                </label>
                <input
                  type="text"
                  required
                  value={hospital}
                  onChange={(e) => setHospital(e.target.value)}
                  placeholder="e.g. Government General Hospital, Ward 3"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Units *</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={units}
                    onChange={(e) => setUnits(Number(e.target.value))}
                    className="w-full px-3 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Urgency *</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                    className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  >
                    {URGENCY_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Date *</label>
                  <input
                    type="date"
                    required
                    min={today}
                    value={requiredDate}
                    onChange={(e) => setRequiredDate(e.target.value)}
                    className="w-full px-2.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Additional Note (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Patient bystander details or surgery timing..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {submitting ? 'Sending Request...' : 'Submit Blood Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showAuthModal && (
        <UserAuthModal
          isOpen
          actionLabel="submit your blood request"
          defaultName={receiverName.trim()}
          defaultMobile={mobile.trim()}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={() => {
            setShowAuthModal(false);
            void executeSubmit();
          }}
        />
      )}
    </div>
  );
}
