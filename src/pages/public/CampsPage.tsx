import { useEffect, useMemo, useState } from 'react';
import { Building2, Calendar, MapPin, PhoneCall, Search, Share2 } from 'lucide-react';
import {
  DISTRICT_LIST,
  EMERGENCY_HELPLINES,
  TN_GOVERNMENT_BLOOD_BANKS,
} from '../../../shared/constants.ts';
import { formatShortDate, type BloodCampRecord } from '../../../shared/types.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { api, extractApiError } from '../../services/api.ts';

export function CampsPage() {
  const { t } = useLanguage();
  const [districtFilter, setDistrictFilter] = useState('');
  const [bankQuery, setBankQuery] = useState('');
  const [camps, setCamps] = useState<BloodCampRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get<{ camps: BloodCampRecord[] }>('/camps', {
        params: { district: districtFilter || undefined },
      })
      .then((res) => {
        if (active) setCamps(res.data?.camps || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load blood donation camps.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [districtFilter]);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    return TN_GOVERNMENT_BLOOD_BANKS.filter((bank) => {
      if (districtFilter && bank.district !== districtFilter) return false;
      if (!q) return true;
      return `${bank.name} ${bank.district} ${bank.town} ${bank.type}`.toLowerCase().includes(q);
    });
  }, [districtFilter, bankQuery]);

  function shareCampWhatsApp(camp: BloodCampRecord) {
    const text = [
      `*BLOOD DONATION CAMP — ${camp.title}*`,
      `Organizer: ${camp.organizer}`,
      `Date: ${formatShortDate(camp.campDate)} (${camp.timeSlot})`,
      `Venue: ${camp.venue}, ${camp.area}, ${camp.district}`,
      `Contact: +91 ${camp.contactMobile}`,
    ].join('\n');
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
            {t('camps.title')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
            {t('camps.subtitle')}
          </p>
        </div>

        <div className="w-full md:w-64">
          <label htmlFor="camp-district" className="block text-xs font-medium text-zinc-600 mb-1.5">
            Filter by District
          </label>
          <select
            id="camp-district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-red-700"
          >
            <option value="">All Tamil Nadu Districts</option>
            {DISTRICT_LIST.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Upcoming Blood Donation Camps */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-red-700" />
          <h2 className="font-display text-2xl font-bold text-zinc-950">
            Upcoming Blood Donation Camps ({camps.length})
          </h2>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-xl bg-white border border-zinc-200 p-5 animate-pulse" />
            ))}
          </div>
        ) : camps.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center space-y-2">
            <p className="font-semibold text-zinc-900">
              No upcoming donation camps listed{districtFilter ? ` in ${districtFilter}` : ''} yet.
            </p>
            <p className="text-sm text-zinc-600">
              Coordinators can publish camps from the Admin Portal, or contact us to list your college or town camp.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {camps.map((camp) => (
              <article
                key={camp._id}
                className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-bold text-zinc-950">{camp.title}</h3>
                    <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-mono font-semibold shrink-0">
                      {formatShortDate(camp.campDate)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-zinc-500">Organized by {camp.organizer}</p>
                  <p className="text-sm text-zinc-700 flex items-start gap-2 pt-1">
                    <MapPin className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
                    <span>
                      {camp.venue}, {camp.area}, {camp.district}
                    </span>
                  </p>
                  <p className="text-xs font-mono text-zinc-600">Time: {camp.timeSlot}</p>
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center gap-2">
                  <a
                    href={`tel:+91${camp.contactMobile}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    Call Organizer
                  </a>
                  <a
                    href={shareCampWhatsApp(camp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Tamil Nadu Government & Medical College Blood Bank Directory */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-red-700" />
            <h2 className="font-display text-2xl font-bold text-zinc-950">
              Tamil Nadu Blood Bank Directory ({filteredBanks.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={bankQuery}
              onChange={(e) => setBankQuery(e.target.value)}
              placeholder="Search blood bank or town..."
              className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBanks.map((bank) => (
            <div
              key={bank.name}
              className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                    {bank.type}
                  </span>
                  <span className="text-xs font-mono font-semibold text-green-700">
                    {bank.hours}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-zinc-950">{bank.name}</h3>
                <p className="text-xs text-zinc-600 mt-1">
                  {bank.town}, {bank.district}
                </p>
              </div>
              <a
                href={`tel:${bank.phone}`}
                className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-red-700 hover:text-red-800 pt-2 border-t border-zinc-100"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                {bank.phone}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency Helplines */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-zinc-950 mb-4">
          24x7 Tamil Nadu Emergency Helplines
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EMERGENCY_HELPLINES.map((h) => (
            <div key={h.label} className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
              <p className="text-xs font-medium text-zinc-500">{h.label}</p>
              <p className="font-mono text-lg font-bold text-red-700 mt-1">{h.number}</p>
              <p className="text-xs text-zinc-600 mt-1">{h.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
