import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PhoneCall } from 'lucide-react';
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS, EMERGENCY_HELPLINES } from '../../../shared/constants.ts';
import type { PublicStats } from '../../../shared/types.ts';
import { BloodJourneyVideoSection } from '../../components/BloodJourneyVideoSection.tsx';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { api } from '../../services/api.ts';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Search Your Town & Blood Group',
    body: 'Filter registered voluntary donors by Tamil Nadu district, town, blood group, and current availability.',
  },
  {
    step: '02',
    title: 'Submit a Verified Blood Request',
    body: 'Send hospital details, required units, and urgency directly to our coordination desk without exposing donor phone numbers.',
  },
  {
    step: '03',
    title: 'Coordinator Matches & Calls Donors',
    body: 'Our admin team receives an instant alert, checks 90-day donor eligibility, and calls matching nearby donors directly.',
  },
  {
    step: '04',
    title: 'Direct Hospital Hand-Off',
    body: 'Once a donor confirms readiness, our coordinator connects the donor with the patient bystander for timely hospital donation.',
  },
];

const AWARENESS_POINTS = [
  {
    title: 'One Donation Aids Up to Three Patients',
    detail: 'Whole blood is separated into red cells, plasma, and platelets to help trauma, surgery, and maternity cases.',
  },
  {
    title: 'Safe 90-Day Recovery Window',
    detail: 'Healthy adults aged 18 to 65 replenish donated red blood cells naturally; UyirBlood enforces a strict 90-day cooldown.',
  },
  {
    title: 'Built for Small Towns & District Hospitals',
    detail: 'When taluk or district blood banks run low on negative or rare groups, verified local volunteers bridge the gap fast.',
  },
];

export function HomePage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get<PublicStats>('/stats')
      .then((res) => {
        if (active && res.data && typeof res.data === 'object' && 'bloodGroupCounts' in res.data) {
          setStats(res.data);
        }
      })
      .catch(() => {
        // Keep clean fallback state if request fails
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section — Balanced 2-column split */}
      <section className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-red-700">
                {t('hero.eyebrow')}
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-zinc-950 text-balance">
                {t('hero.title')}
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                {t('hero.subtitle')}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/find-donors"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {t('hero.ctaFind')}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/request-blood"
                  className="inline-flex items-center justify-center px-6 py-3.5 min-h-[48px] bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {t('hero.ctaRequest')}
                </Link>
                <Link
                  to="/camps"
                  className="inline-flex items-center justify-center px-4 py-3.5 min-h-[48px] text-red-700 hover:text-red-800 hover:bg-red-50/70 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {t('nav.camps')} &rarr;
                </Link>
              </div>

              <p className="text-xs text-zinc-500">
                100% voluntary service · Privacy-protected mobile numbers · 90-day donor eligibility tracking
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-64 sm:h-80 lg:h-full min-h-[320px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100">
                <SafeImage
                  src="/src/assets/images/hero_blood_donation_tn_1796881429150.jpg"
                  alt="Modern community blood donation clinic in Tamil Nadu prepared for voluntary donors"
                  fallbackTitle="Tamil Nadu Community Blood Donation Clinic"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Live Stats Strip — full-width row below hero split */}
          <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-zinc-500">{t('stats.registered')}</p>
              <p className="mt-1.5 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-zinc-950">
                {loadingStats ? '—' : stats?.totalDonors ?? 0}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Across 20 Tamil Nadu districts</p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500">{t('stats.available')}</p>
              <p className="mt-1.5 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-green-700">
                {loadingStats ? '—' : stats?.availableDonors ?? 0}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Active &amp; reachable on call</p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500">{t('stats.eligible')}</p>
              <p className="mt-1.5 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-zinc-950">
                {loadingStats ? '—' : stats?.eligibleDonors ?? 0}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Cleared 90-day donation gap</p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500">{t('stats.fulfilled')}</p>
              <p className="mt-1.5 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-red-700">
                {loadingStats ? '—' : stats?.fulfilledRequests ?? 0}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Coordinated hospital matches</p>
            </div>
          </div>
        </div>
      </section>

      {/* Blood Group Wise Donor Count */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
              {t('home.bloodGroupsTitle')}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-zinc-600">
              {t('home.bloodGroupsSub')}
            </p>
          </div>
          <Link
            to="/find-donors"
            className="text-sm font-semibold text-red-700 hover:text-red-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {t('home.browseAll')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {BLOOD_GROUPS.map((group) => {
            const count = stats?.bloodGroupCounts?.[group] ?? 0;
            const subtitle =
              group === 'Oh+'
                ? 'Bombay +'
                : group === 'Oh-'
                  ? 'Bombay -'
                  : 'View donors';
            return (
              <Link
                key={group}
                to={`/find-donors?bloodGroup=${encodeURIComponent(group)}`}
                title={BLOOD_GROUP_LABELS[group]}
                className="group bg-white border border-zinc-200 hover:border-red-300 rounded-xl p-4 sm:p-5 flex items-center justify-between transition-colors"
              >
                <div>
                  <span className="font-display text-xl sm:text-2xl font-bold text-red-700">
                    {group}
                  </span>
                  <p className="mt-1 text-xs text-zinc-500 group-hover:text-zinc-700">
                    {subtitle}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-zinc-950">
                    {loadingStats ? '—' : count}
                  </span>
                  <p className="text-xs text-zinc-500">
                    {count === 1 ? 'donor' : 'donors'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Realistic Animated Blood Donation Journey Video Section */}
      <BloodJourneyVideoSection />

      {/* How It Works */}
      <section className="bg-white border-y border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
              How Blood Request Coordination Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-600">
              Every request is reviewed by a coordinator to protect donor privacy and ensure fast,
              reliable hospital support.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="space-y-3 pt-4 border-t border-zinc-200">
                <span className="font-mono text-sm font-semibold text-red-700">{item.step}.</span>
                <h3 className="font-display text-lg font-semibold text-zinc-950">{item.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Awareness Section — Why Donate Blood */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100">
              <SafeImage
                src="/src/assets/images/awareness_community_care_1796881428633.jpg"
                alt="Doctor consulting with a voluntary blood donor in Tamil Nadu"
                fallbackTitle="Voluntary Donor Care & Health Screening"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 text-balance">
                Why Voluntary Blood Donation Matters Across Tamil Nadu
              </h2>
              <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
                Blood cannot be manufactured. Local donor registries ensure families in smaller towns
                do not lose precious time searching for rare blood groups during medical emergencies.
              </p>
            </div>

            <div className="divide-y divide-zinc-200 border-y border-zinc-200">
              {AWARENESS_POINTS.map((point) => (
                <div key={point.title} className="py-4">
                  <h3 className="text-base font-semibold text-zinc-950">{point.title}</h3>
                  <p className="mt-1 text-sm text-zinc-600 leading-relaxed">{point.detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to="/become-donor"
                className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Register as a Donor
              </Link>
              <Link
                to="/compatibility"
                className="text-sm font-semibold text-zinc-800 hover:text-red-700 transition-colors"
              >
                Check Blood Compatibility Chart
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Contact Section */}
      <section className="bg-zinc-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Emergency Helplines
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                For life-threatening emergencies, call state medical services immediately while
                submitting your hospital blood request here.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {EMERGENCY_HELPLINES.map((line) => (
                <a
                  key={line.number}
                  href={`tel:${line.number.replace(/\s+/g, '')}`}
                  className="bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700 rounded-xl p-4 transition-colors block"
                >
                  <div className="flex items-center justify-between text-zinc-400 mb-2">
                    <span className="text-xs font-medium">{line.label}</span>
                    <PhoneCall className="w-4 h-4 text-red-400 shrink-0" />
                  </div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-white">
                    {line.number}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400 leading-snug">{line.note}</p>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
