import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BLOOD_GROUP_LABELS,
  DISTRICT_LIST,
  GENDERS,
  TAMIL_NADU_DISTRICTS,
  type BloodGroup,
  type Gender,
} from '../../../shared/constants.ts';
import type { PublicDonor } from '../../../shared/types.ts';
import { api, extractApiError } from '../../services/api.ts';
import { hasAuthenticatedUser } from '../../services/userAuth.ts';
import { DonorIdCard } from '../../components/DonorIdCard.tsx';
import { UserAuthModal } from '../../components/UserAuthModal.tsx';

export function BecomeDonorPage() {
  const [name, setName] = useState('');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState<Gender>('Male');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState('Chennai');
  const [area, setArea] = useState('T. Nagar');
  const [customArea, setCustomArea] = useState('');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registeredDonor, setRegisteredDonor] = useState<PublicDonor | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const areaOptions = useMemo(() => TAMIL_NADU_DISTRICTS[district] || [], [district]);
  const today = new Date().toISOString().slice(0, 10);

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    const list = TAMIL_NADU_DISTRICTS[nextDistrict] || [];
    setArea(list[0] || '__other__');
    setCustomArea('');
  }

  async function executeSubmit(parsedAge: number, finalArea: string) {
    setSubmitting(true);
    try {
      const { data } = await api.post<{ donor: PublicDonor }>('/donors', {
        name: name.trim(),
        age: parsedAge,
        gender,
        bloodGroup,
        mobile: mobile.trim(),
        email: email.trim() || undefined,
        area: finalArea,
        district,
        lastDonationDate: lastDonationDate || null,
        isAvailable,
        consent: true,
      });
      setRegisteredDonor(data.donor);
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed. Please check your details.');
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

    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 65) {
      setError('Donor age must be between 18 and 65 years.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    const finalArea = area === '__other__' ? customArea.trim() : area;
    if (finalArea.length < 2) {
      setError('Please select or enter your town/area name.');
      return;
    }
    if (!consent) {
      setError('Please confirm your voluntary donor consent checkbox to register.');
      return;
    }

    const signedIn = await hasAuthenticatedUser();
    if (!signedIn) {
      setShowAuthModal(true);
      return;
    }

    await executeSubmit(parsedAge, finalArea);
  }

  if (registeredDonor) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-green-50 text-green-700 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            Thank You for Registering, {registeredDonor.name}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-lg mx-auto">
            Your voluntary donor profile ({registeredDonor.bloodGroup} · {registeredDonor.area},{' '}
            {registeredDonor.district}) is now listed with a masked contact number (
            <span className="font-mono font-medium text-zinc-900">
              {registeredDonor.maskedMobile}
            </span>
            ). Current status:{' '}
            <span className="font-semibold text-zinc-900">{registeredDonor.eligibility.label}</span>.
          </p>

          <div className="pt-2 text-left max-w-md mx-auto">
            <DonorIdCard donor={registeredDonor} />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/find-donors"
              className="px-5 py-3 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              View Donor Directory
            </Link>
            <button
              type="button"
              onClick={() => {
                setRegisteredDonor(null);
                setName('');
                setMobile('');
                setEmail('');
                setLastDonationDate('');
                setConsent(false);
              }}
              className="px-5 py-3 min-h-[44px] bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium rounded-lg transition-colors"
            >
              Register Another Donor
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
              Become a Blood Donor
            </h1>
            <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
              Join voluntary donors across Tamil Nadu. Your phone number is never shown publicly —
              only verified coordinators contact you during genuine emergencies in your town.
            </p>
          </div>

          <div className="border-t border-zinc-200 pt-5 space-y-3 text-sm text-zinc-600">
            <h2 className="font-semibold text-zinc-950">Basic Eligibility Checklist</h2>
            <ul className="space-y-2 list-disc pl-5">
              <li>Age between 18 and 65 years</li>
              <li>Minimum body weight of 45 kg</li>
              <li>At least 90 days since your last whole blood donation</li>
              <li>Generally healthy with no recent fever or infection</li>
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
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Karthik Subramanian"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Age (18–65) *</label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full px-3 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  >
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">Blood Group *</label>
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
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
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
                  <option value="__other__">Other town / village...</option>
                </select>
              </div>
            </div>

            {area === '__other__' && (
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Enter Your Town / Area Name *
                </label>
                <input
                  type="text"
                  required
                  value={customArea}
                  onChange={(e) => setCustomArea(e.target.value)}
                  placeholder="Enter town or locality name"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Last Donation Date (Leave blank if never donated)
                </label>
                <input
                  type="date"
                  max={today}
                  value={lastDonationDate}
                  onChange={(e) => setLastDonationDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>
              <div className="flex flex-col justify-end">
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-zinc-300 bg-zinc-50 cursor-pointer">
                  <span className="text-sm font-medium text-zinc-800">Available for donation calls</span>
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-red-700 rounded"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-red-700 rounded shrink-0"
                />
                <span className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  I voluntarily register as an unpaid blood donor and consent to UyirBlood regional
                  coordinators contacting me by phone when a verified blood need arises in my area.
                  My mobile number will remain masked on public pages.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {submitting ? 'Registering Donor...' : 'Complete Donor Registration'}
            </button>
          </form>
        </div>
      </div>

      {showAuthModal && (
        <UserAuthModal
          isOpen
          actionLabel="complete donor registration"
          defaultName={name.trim()}
          defaultEmail={email.trim()}
          defaultMobile={mobile.trim()}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={() => {
            setShowAuthModal(false);
            const finalArea = area === '__other__' ? customArea.trim() : area;
            void executeSubmit(Number(age), finalArea);
          }}
        />
      )}
    </div>
  );
}
