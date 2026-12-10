import { Link } from 'react-router-dom';
import { SafeImage } from '../../components/SafeImage.tsx';

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      <div className="space-y-4">
        <p className="text-sm font-medium text-red-700">About UyirBlood</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight text-balance">
          A privacy-first voluntary blood donor network built for Tamil Nadu towns and cities.
        </h1>
        <p className="text-base text-zinc-600 leading-relaxed max-w-3xl">
          Finding a compatible blood donor in smaller towns often relies on fragmented WhatsApp
          forwards and unverified phone lists. UyirBlood organizes voluntary donors by district,
          town, blood group, and 90-day medical eligibility — routed through a dedicated
          coordination desk so neither patients nor donors face harassment or outdated numbers.
        </p>
      </div>

      <div className="rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100 h-64 sm:h-96">
        <SafeImage
          src="/src/assets/images/about_tamilnadu_network_1796881430688.jpg"
          alt="Regional community health center in Tamil Nadu"
          fallbackTitle="Tamil Nadu Regional Blood Coordination Network"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-zinc-200 py-8">
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">01. Protected Privacy</h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Public search results display only masked phone numbers (such as 98XXXXXX21). Full
            contact details are accessible exclusively to verified coordinators handling an active
            hospital request.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">02. Automatic 90-Day Cooldown</h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Every donor listing automatically computes eligibility based on their last donation date,
            ensuring donors are never called before their safe 90-day recovery period completes.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">03. 100% Non-Commercial</h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Blood donation on UyirBlood is strictly voluntary and unpaid. We never charge patients or
            donors for coordination and immediately remove any account found requesting payment.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Ready to strengthen your town&apos;s donor network?
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Register in under two minutes or submit an active hospital request.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/become-donor"
            className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            Become a Donor
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
