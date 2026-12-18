import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Share2 } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BLOOD_GROUP_LABELS,
  DISTRICT_LIST,
  TAMIL_NADU_DISTRICTS,
  URGENCY_LEVELS,
  type BloodGroup,
  type UrgencyLevel,
} from '../../../shared/constants.ts';
import { api, extractApiError } from '../../services/api.ts';
import { hasAuthenticatedUser } from '../../services/userAuth.ts';
import { UserAuthModal } from '../../components/UserAuthModal.tsx';
import { buildEmergencyWhatsAppUrl } from '../../utils/share.ts';

export function RequestBloodPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [receiverName, setReceiverName] = useState('');
  const [mobile, setMobile] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [units, setUnits] = useState(1);
  const [hospital, setHospital] = useState('');
  const [district, setDistrict] = useState('Chennai');
  const [area, setArea] = useState('T. Nagar');
  const [customArea, setCustomArea] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Urgent');
  const [requiredDate, setRequiredDate] = useState(today);
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{ requestId: string; message: string } | null>(
    null
  );
  const [showAuthModal, setShowAuthModal] = useState(false);

  const areaOptions = useMemo(() => TAMIL_NADU_DISTRICTS[district] || [], [district]);

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    const list = TAMIL_NADU_DISTRICTS[nextDistrict] || [];
    setArea(list[0] || '__other__');
    setCustomArea('');
  }

  async function executeSubmit(finalArea: string) {
    setSubmitting(true);
    try {
      const { data } = await api.post<{ requestId: string; message: string }>('/requests', {
        receiverName: receiverName.trim(),
        mobile: mobile.trim(),
        bloodGroup,
        units: Number(units),
        hospital: hospital.trim(),
        area: finalArea,
        district,
        urgency,
        requiredDate,
        note: note.trim(),
      });
      setConfirmation({ requestId: data.requestId, message: data.message });
    } catch (err) {
      const msg = extractApiError(err, 'Could not submit blood request. Please try again.');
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
    const finalArea = area === '__other__' ? customArea.trim() : area;
    if (finalArea.length < 2) {
      setError('Select or enter the area/town of the hospital.');
      return;
    }

    const signedIn = await hasAuthenticatedUser();
    if (!signedIn) {
      setShowAuthModal(true);
      return;
    }

    await executeSubmit(finalArea);
  }

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-green-50 text-green-700 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            Blood Request Dispatched
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-lg mx-auto">
            {confirmation.message}
          </p>
          <p className="text-xs font-mono text-zinc-500">
            Reference ID: <span className="text-zinc-900 font-semibold">{confirmation.requestId}</span>
            {' · '}
            Emergency 104 / 108 available 24x7
          </p>
          <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
            <Link
              to={`/find-donors?bloodGroup=${encodeURIComponent(bloodGroup)}&district=${encodeURIComponent(district)}`}
              className="px-5 py-3 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              View Matching Donors in {district}
            </Link>
            <a
              href={buildEmergencyWhatsAppUrl({
                bloodGroup,
                units,
                receiverName: receiverName.trim(),
                hospital: hospital.trim(),
                area: area === '__other__' ? customArea.trim() || district : area,
                district,
                urgency,
                requiredDate,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <Share2 className="w-4 h-4" />
              Share on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setReceiverName('');
                setMobile('');
                setHospital('');
                setNote('');
              }}
              className="px-5 py-3 min-h-[44px] bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium rounded-lg transition-colors"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-4 space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">
              Request Blood
            </h1>
            <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
              Every request triggers an immediate live alert on our admin coordination dashboard so
              our staff can contact eligible donors in your town right away.
            </p>
          </div>

          <div className="border-t border-zinc-200 pt-5 space-y-3 text-sm text-zinc-600">
            <h2 className="font-semibold text-zinc-950">Tips for Faster Matching</h2>
            <ul className="space-y-2 list-disc pl-5">
              <li>Keep the hospital requisition slip ready for the blood bank</li>
              <li>Provide an active mobile number of the hospital bystander</li>
              <li>Mention the exact ward or ICU floor in the note field</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-8 space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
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
                  placeholder="Full name of patient or attender"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Bystander Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Blood Group Needed *
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {BLOOD_GROUP_LABELS[bg]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Units Needed *
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Required Date *
                </label>
                <input
                  type="date"
                  required
                  min={today}
                  value={requiredDate}
                  onChange={(e) => setRequiredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-zinc-800 mb-1.5">Urgency Level *</span>
              <div className="grid grid-cols-3 gap-2 p-1 bg-zinc-100 rounded-lg">
                {URGENCY_LEVELS.map((level) => {
                  const active = urgency === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setUrgency(level)}
                      className={`py-2.5 min-h-[44px] text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? level === 'Critical'
                            ? 'bg-red-700 text-white'
                            : level === 'Urgent'
                              ? 'bg-amber-600 text-white'
                              : 'bg-zinc-900 text-white'
                          : 'text-zinc-700 hover:text-zinc-950'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                Hospital Name &amp; Address *
              </label>
              <input
                type="text"
                required
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                placeholder="e.g. Government Rajaji Hospital, Madurai"
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">District *</label>
                <select
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                >
                  {DISTRICT_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">Area / Town *</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                >
                  {areaOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                  <option value="__other__">Other town / locality...</option>
                </select>
              </div>
            </div>

            {area === '__other__' && (
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Enter Town / Locality *
                </label>
                <input
                  type="text"
                  required
                  value={customArea}
                  onChange={(e) => setCustomArea(e.target.value)}
                  placeholder="Town or area name"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                Additional Note (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ward number, surgery schedule, or blood component needed (whole blood / platelets)"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {submitting ? 'Sending Alert to Coordinator...' : 'Submit Blood Request'}
            </button>
          </form>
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
            const finalArea = area === '__other__' ? customArea.trim() : area;
            void executeSubmit(finalArea);
          }}
        />
      )}
    </div>
  );
}
