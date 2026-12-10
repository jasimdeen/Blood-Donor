import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

const FAQ_ITEMS = [
  {
    q: 'Why are donor mobile numbers masked on the Find Donors page?',
    a: 'We mask donor mobile numbers (for example, 98XXXXXX21) to prevent spam calls, automated scraping, and misuse — especially to keep women and young donors safe. When you submit a request, our admin coordinator verifies the hospital need and calls matching donors directly.',
  },
  {
    q: 'How does the 90-day eligibility status work?',
    a: 'Under Indian blood transfusion guidelines, whole blood donors must wait at least 90 days between donations. If a donor has never donated or their last donation date was more than 90 days ago, they show as Eligible. Otherwise, the exact date they become eligible again is displayed.',
  },
  {
    q: 'Is there any fee to request blood or register as a donor?',
    a: 'No. UyirBlood is strictly a voluntary, free public service. Neither UyirBlood nor any registered donor is permitted to request money for blood donation.',
  },
  {
    q: 'How quickly will the coordinator respond to an urgent or critical request?',
    a: 'Every submitted blood request triggers an instant real-time notification on our Admin Dashboard along with an email alert. Critical and Urgent requests are prioritized immediately so matching donors in the same town or district are contacted as quickly as possible.',
  },
  {
    q: 'Can I update my availability or last donation date after I donate?',
    a: 'Yes. Send us a quick message through the Contact page with your registered name, town, and latest donation date. Our admin will update your last donation date and availability status immediately.',
  },
  {
    q: 'What should I bring when going to donate blood at a hospital?',
    a: 'Carry a government-issued photo ID (such as Aadhaar, Voter ID, or Driving License), eat a light non-fatty meal 2–3 hours beforehand, and drink plenty of water. Do not donate on an empty stomach.',
  },
];

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-600">
          Clear answers about donor privacy, blood requests, and 90-day eligibility across Tamil Nadu.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-200">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 hover:bg-zinc-50 transition-colors"
              >
                <span className="font-display text-base sm:text-lg font-semibold text-zinc-950">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-red-700' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 text-sm text-zinc-600 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-sm text-zinc-600">
        Have another question?{' '}
        <Link to="/contact" className="font-semibold text-red-700 hover:underline">
          Send a message to our coordination desk
        </Link>
        .
      </div>
    </div>
  );
}
