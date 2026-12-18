import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import {
  ALL_AREAS,
  BLOOD_GROUPS,
  BLOOD_GROUP_LABELS,
  DISTRICT_LIST,
  getCompatibleDonorGroups,
  TAMIL_NADU_DISTRICTS,
  type BloodGroup,
} from '../../../shared/constants.ts';
import { formatShortDate, type PublicDonor } from '../../../shared/types.ts';
import { RequestBloodModal } from '../../components/RequestBloodModal.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { api, extractApiError } from '../../services/api.ts';

interface DonorsResponse {
  donors: PublicDonor[];
  total: number;
  page: number;
  totalPages: number;
}

export function FindDonorsPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [district, setDistrict] = useState(searchParams.get('district') || '');
  const [area, setArea] = useState(searchParams.get('area') || '');
  const [bloodGroup, setBloodGroup] = useState(searchParams.get('bloodGroup') || '');
  const [includeCompatible, setIncludeCompatible] = useState(
    searchParams.get('includeCompatible') === 'true'
  );
  const [availableOnly, setAvailableOnly] = useState(searchParams.get('availableOnly') === 'true');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<DonorsResponse>({
    donors: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDonor, setSelectedDonor] = useState<PublicDonor | null>(null);

  const areaOptions = useMemo(() => {
    if (district && TAMIL_NADU_DISTRICTS[district]) {
      return TAMIL_NADU_DISTRICTS[district];
    }
    return ALL_AREAS;
  }, [district]);

  const compatibleGroups = useMemo(
    () => (bloodGroup ? getCompatibleDonorGroups(bloodGroup as BloodGroup) : []),
    [bloodGroup]
  );

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (district) nextParams.set('district', district);
    if (area) nextParams.set('area', area);
    if (bloodGroup) nextParams.set('bloodGroup', bloodGroup);
    if (includeCompatible) nextParams.set('includeCompatible', 'true');
    if (availableOnly) nextParams.set('availableOnly', 'true');
    setSearchParams(nextParams, { replace: true });
  }, [district, area, bloodGroup, includeCompatible, availableOnly, setSearchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get<DonorsResponse>('/donors', {
        params: {
          district: district || undefined,
          area: area || undefined,
          bloodGroup: bloodGroup || undefined,
          includeCompatible: includeCompatible ? 'true' : 'false',
          availableOnly: availableOnly ? 'true' : 'false',
          page,
          limit: 9,
        },
      })
      .then((res) => {
        if (active && res.data && Array.isArray(res.data.donors)) {
          setData(res.data);
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not load donors list.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [district, area, bloodGroup, includeCompatible, availableOnly, page]);

  function handleDistrictChange(value: string) {
    setDistrict(value);
    setArea('');
    setPage(1);
  }

  function handleResetFilters() {
    setDistrict('');
    setArea('');
    setBloodGroup('');
    setIncludeCompatible(false);
    setAvailableOnly(false);
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    district || area || bloodGroup || includeCompatible || availableOnly
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          {t('find.title')}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
          {t('find.subtitle')}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="filter-district" className="block text-xs font-medium text-zinc-600 mb-1.5">
              District
            </label>
            <select
              id="filter-district"
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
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

          <div>
            <label htmlFor="filter-area" className="block text-xs font-medium text-zinc-600 mb-1.5">
              Area / Town
            </label>
            <select
              id="filter-area"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-red-700"
            >
              <option value="">All Areas / Towns</option>
              {areaOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-blood" className="block text-xs font-medium text-zinc-600 mb-1.5">
              Blood Group
            </label>
            <select
              id="filter-blood"
              value={bloodGroup}
              onChange={(e) => {
                setBloodGroup(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-red-700"
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {BLOOD_GROUP_LABELS[bg]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-zinc-300 bg-zinc-50 cursor-pointer select-none">
              <span className="text-sm font-medium text-zinc-800">{t('find.availableOnly')}</span>
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => {
                  setAvailableOnly(e.target.checked);
                  setPage(1);
                }}
                className="w-4 h-4 accent-red-700 rounded"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono tabular-nums">
              Showing {data.donors.length} of {data.total} registered donors
            </span>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-300 bg-white text-xs font-medium text-zinc-800 cursor-pointer select-none hover:bg-zinc-50">
              <input
                type="checkbox"
                checked={includeCompatible}
                onChange={(e) => {
                  setIncludeCompatible(e.target.checked);
                  setPage(1);
                }}
                className="w-3.5 h-3.5 accent-red-700 rounded"
              />
              <span>{t('find.compatible')}</span>
            </label>
            {bloodGroup && includeCompatible && compatibleGroups.length > 0 && (
              <span className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                Compatible donors: {compatibleGroups.join(', ')}
              </span>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 font-medium text-red-700 hover:text-red-800 min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div role="alert" className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Loading Spinner & Skeletons */}
      {loading ? (
        <div className="space-y-6">
          <div className="flex items-center justify-center py-4 gap-3 text-sm text-zinc-600">
            <div className="w-5 h-5 border-2 border-red-700 border-t-transparent rounded-full animate-spin" />
            <span>Searching donors...</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-zinc-100" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-36 bg-zinc-100 rounded" />
                    <div className="h-3 w-24 bg-zinc-100 rounded" />
                  </div>
                </div>
                <div className="h-16 bg-zinc-50 rounded-lg" />
                <div className="h-10 bg-zinc-100 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ) : data.donors.length === 0 ? (
        /* Empty State */
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-500 mx-auto flex items-center justify-center mb-4">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-bold text-zinc-950">No donors found</h2>
          <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
            No donors match your selected filters right now. Try broadening your area to the full
            district, or submit a blood request so our admin desk can check nearby towns.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-zinc-800 border border-zinc-300 hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Clear All Filters
              </button>
            )}
            <Link
              to="/request-blood"
              className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors"
            >
              Submit Emergency Request
            </Link>
          </div>
        </div>
      ) : (
        /* Donor Cards Grid */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.donors.map((donor) => (
              <article
                key={donor._id}
                className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    {/* Highlighted Blood Group Monogram Tile */}
                    <div
                      aria-label={`Blood group ${donor.bloodGroup}`}
                      className="w-12 h-12 rounded-lg bg-red-50 border border-red-200 text-red-800 font-display text-lg font-bold flex items-center justify-center shrink-0"
                    >
                      {donor.bloodGroup}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display text-lg font-semibold text-zinc-950 truncate">
                          {donor.name}
                        </h2>
                        {includeCompatible && bloodGroup && donor.bloodGroup !== bloodGroup && (
                          <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            Compatible match
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {donor.area}, {donor.district}
                        {donor.isVerified ? ' · Verified Donor' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Clean Unboxed Metadata List */}
                  <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 pt-3 border-t border-zinc-100 text-xs">
                    <div>
                      <dt className="text-zinc-500">Availability</dt>
                      <dd
                        className={`mt-0.5 font-semibold ${
                          donor.isAvailable ? 'text-green-700' : 'text-zinc-500'
                        }`}
                      >
                        {donor.isAvailable ? 'Available' : 'Currently Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Masked Mobile</dt>
                      <dd className="mt-0.5 font-mono tabular-nums font-medium text-zinc-800">
                        {donor.maskedMobile}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Last Donation</dt>
                      <dd className="mt-0.5 font-medium text-zinc-800">
                        {donor.lastDonationDate
                          ? formatShortDate(donor.lastDonationDate)
                          : 'First-time / Not recorded'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Eligibility (90-day rule)</dt>
                      <dd
                        className={`mt-0.5 font-semibold ${
                          donor.eligibility.isEligible ? 'text-green-700' : 'text-amber-700'
                        }`}
                      >
                        {donor.eligibility.label}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDonor(donor)}
                  className="w-full py-2.5 px-4 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  Send Request
                </button>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-zinc-200 pt-6">
              <p className="text-xs font-mono tabular-nums text-zinc-600">
                Page {data.page} of {data.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-40 transition-colors"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedDonor && (
        <RequestBloodModal donor={selectedDonor} onClose={() => setSelectedDonor(null)} />
      )}
    </div>
  );
}
