import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BLOOD_COMPATIBILITY_CHART,
  BLOOD_GROUP_LABELS,
  type BloodGroup,
} from '../../../shared/constants.ts';

const ELIGIBILITY_RULES = [
  { rule: 'Age Range', detail: '18 to 65 years old (first-time donors under 60).' },
  { rule: 'Minimum Weight', detail: '45 kg or above with stable blood pressure and pulse.' },
  { rule: 'Hemoglobin Level', detail: 'At least 12.5 g/dL, checked at the blood bank before donation.' },
  { rule: '90-Day Cooldown', detail: 'Wait at least 90 days (3 months) between whole blood donations.' },
  { rule: 'Recent Health', detail: 'No fever, cold, antibiotics, tattooing, or major surgery in recent months.' },
];

const DONATION_BENEFITS = [
  'Saves up to three lives per whole-blood donation via component separation.',
  'Includes a complimentary pre-donation hemoglobin, blood pressure, and infection screening.',
  'Stimulates fresh red blood cell production and supports healthy iron balance.',
  'Builds resilient community readiness in district and taluk hospitals.',
];

const MYTHS_AND_FACTS = [
  {
    myth: 'Donating blood causes permanent weakness or lowers immunity.',
    fact: 'Your body replaces donated plasma volume within 24–48 hours and red cells within a few weeks. Most donors return to normal daily work the same day after rest and hydration.',
  },
  {
    myth: 'Blood donation is painful and takes several hours.',
    fact: 'Only a brief pinch is felt at needle insertion. The actual blood collection takes 8 to 10 minutes, and the entire clinic visit is usually under 45 minutes.',
  },
  {
    myth: 'I can catch an infection while donating blood.',
    fact: 'Licensed blood banks use brand-new, sterile, single-use needles and collection bags for every donor, making cross-infection impossible.',
  },
  {
    myth: 'Common blood groups like O+ or B+ are never in short supply.',
    fact: 'Because O+ and B+ are the most common blood groups in Tamil Nadu, they are also the most frequently requested in hospitals every single day.',
  },
];

export function CompatibilityPage() {
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O+');
  const activeRow =
    BLOOD_COMPATIBILITY_CHART.find((row) => row.bloodGroup === selectedGroup) ||
    BLOOD_COMPATIBILITY_CHART[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          Blood Compatibility &amp; Donor Awareness
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
          Understand red blood cell compatibility, donor eligibility guidelines under Indian blood
          transfusion standards, and facts that clear common fears around donating blood.
        </p>
      </div>

      {/* Interactive Selector + Summary */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950">
            Interactive Compatibility Checker
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Select a blood group to see who it can donate red blood cells to and receive from.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2">
          {BLOOD_COMPATIBILITY_CHART.map((row) => {
            const isSelected = row.bloodGroup === selectedGroup;
            return (
              <button
                key={row.bloodGroup}
                type="button"
                title={BLOOD_GROUP_LABELS[row.bloodGroup]}
                onClick={() => setSelectedGroup(row.bloodGroup)}
                className={`py-3 min-h-[48px] font-display text-sm sm:text-base font-bold rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-red-700 text-white border-red-700'
                    : 'bg-zinc-50 text-zinc-900 border-zinc-200 hover:border-red-300'
                }`}
              >
                {row.bloodGroup}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-zinc-200">
          <div>
            <p className="text-xs font-medium text-zinc-500">Can Donate Red Cells To</p>
            <p className="mt-2 font-mono text-base font-semibold text-zinc-950">
              {activeRow.canDonateTo.join(' · ')}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500">Can Receive Red Cells From</p>
            <p className="mt-2 font-mono text-base font-semibold text-red-700">
              {activeRow.canReceiveFrom.join(' · ')}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-500">Estimated Share in Tamil Nadu</p>
            <p className="mt-2 font-mono tabular-nums text-base font-semibold text-zinc-950">
              {activeRow.populationShareTN}
            </p>
            <Link
              to={`/find-donors?bloodGroup=${encodeURIComponent(activeRow.bloodGroup)}`}
              className="mt-2 inline-block text-xs font-semibold text-red-700 hover:underline"
            >
              Find {activeRow.bloodGroup} donors now
            </Link>
          </div>
        </div>
      </section>

      {/* Complete Compatibility Table */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-zinc-950">
          Complete Red Blood Cell Compatibility Chart
        </h2>
        <div className="bg-white border border-zinc-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3.5 px-4">Blood Group</th>
                <th className="py-3.5 px-4">Can Donate To</th>
                <th className="py-3.5 px-4">Can Receive From</th>
                <th className="py-3.5 px-4 text-right">Est. Prevalence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {BLOOD_COMPATIBILITY_CHART.map((row) => (
                <tr key={row.bloodGroup} className="hover:bg-zinc-50/70">
                  <td className="py-3.5 px-4 font-display font-bold text-red-700 whitespace-nowrap">
                    {BLOOD_GROUP_LABELS[row.bloodGroup]}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs sm:text-sm text-zinc-800">
                    {row.canDonateTo.join(', ')}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs sm:text-sm text-zinc-800">
                    {row.canReceiveFrom.join(', ')}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs sm:text-sm text-zinc-600 text-right">
                    {row.populationShareTN}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Note: Individuals with the rare Bombay phenotype (<span className="font-mono font-semibold text-zinc-700">Oh+</span> /{' '}
          <span className="font-mono font-semibold text-zinc-700">Oh-</span>) lack the H antigen and can only safely receive
          matched Bombay (<span className="font-mono font-semibold text-zinc-700">Oh</span>) blood. Subgroups{' '}
          <span className="font-mono font-semibold text-zinc-700">A2</span> and{' '}
          <span className="font-mono font-semibold text-zinc-700">A2B</span> are matched conservatively to protect recipients with
          anti-A1 antibodies.
        </p>
      </section>

      {/* Eligibility & Benefits */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold text-zinc-950">Donor Eligibility Rules</h2>
          <dl className="divide-y divide-zinc-100">
            {ELIGIBILITY_RULES.map((item) => (
              <div key={item.rule} className="py-3.5 first:pt-0 last:pb-0">
                <dt className="text-sm font-semibold text-zinc-950">{item.rule}</dt>
                <dd className="mt-1 text-sm text-zinc-600 leading-relaxed">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold text-zinc-950">Benefits of Donating Blood</h2>
          <ul className="space-y-3.5 text-sm text-zinc-600 leading-relaxed list-disc pl-5">
            {DONATION_BENEFITS.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <div className="pt-4 border-t border-zinc-100">
            <Link
              to="/become-donor"
              className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Register as a Voluntary Donor
            </Link>
          </div>
        </div>
      </section>

      {/* Myths and Facts */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-zinc-950">Myths &amp; Facts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {MYTHS_AND_FACTS.map((item) => (
            <div key={item.myth} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3">
              <div>
                <p className="text-xs font-semibold text-red-700">Myth</p>
                <h3 className="mt-1 font-display text-base font-semibold text-zinc-950">
                  {item.myth}
                </h3>
              </div>
              <div className="pt-3 border-t border-zinc-100">
                <p className="text-xs font-semibold text-green-700">Fact</p>
                <p className="mt-1 text-sm text-zinc-600 leading-relaxed">{item.fact}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
