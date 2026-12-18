import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Droplets, HeartHandshake, Home, Languages, Menu, MessageCircle, Search, X } from 'lucide-react';
import { COORDINATION_CONTACT } from '../../shared/constants.ts';
import { useLanguage, type TranslationKey } from '../context/LanguageContext.tsx';

const DESKTOP_NAV: Array<{ to: string; key: TranslationKey; end: boolean }> = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/about', key: 'nav.about', end: false },
  { to: '/find-donors', key: 'nav.findDonors', end: false },
  { to: '/become-donor', key: 'nav.becomeDonor', end: false },
  { to: '/my-requests', key: 'nav.myRequests', end: false },
  { to: '/camps', key: 'nav.camps', end: false },
  { to: '/compatibility', key: 'nav.compatibility', end: false },
  { to: '/contact', key: 'nav.contact', end: false },
];

const SECONDARY_LINKS = [
  { to: '/faq', label: 'FAQ' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Use' },
];

export function PublicLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { lang, toggleLang, t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-900">
      {/* Strict 3-Zone Top Bar Contract separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 rounded"
          >
            Uyir<span className="text-red-700">Blood</span>
          </Link>

          {/* Zone 2: Primary navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-3.5 lg:gap-5 xl:gap-6 text-sm font-medium text-zinc-600"
          >
            {DESKTOP_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    isActive
                      ? 'text-zinc-950 border-red-700'
                      : 'border-transparent hover:text-zinc-950 hover:border-zinc-300'
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language toggle & primary action button (desktop) / menu trigger (mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language between English and Tamil"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-red-700" />
              <span>{lang === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>
            <Link
              to="/request-blood"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              {t('nav.requestBlood')}
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over menu for secondary links */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white border-l border-zinc-200 p-5 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
                <span className="font-display text-lg font-bold text-zinc-900">
                  Uyir<span className="text-red-700">Blood</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 flex flex-col gap-1">
                {DESKTOP_NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="px-3 py-3 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-100"
                  >
                    {t(item.key)}
                  </Link>
                ))}
                <Link
                  to="/request-blood"
                  onClick={() => setDrawerOpen(false)}
                  className="px-3 py-3 rounded-lg text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  {t('nav.requestBlood')}
                </Link>
                <div className="my-2 border-t border-zinc-200" />
                {SECONDARY_LINKS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm text-zinc-600 hover:bg-zinc-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <p className="text-xs text-zinc-500 pt-4 border-t border-zinc-200">
              Tamil Nadu Voluntary Blood Coordination Network. Emergency Helpline: 104 / 108.
            </p>
          </div>
        </div>
      )}

      {/* Main content area — bottom padding on mobile clears fixed tab bar */}
      <main className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-zinc-200 pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-200">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="font-display text-lg font-bold text-zinc-900">
                Uyir<span className="text-red-700">Blood</span>
              </Link>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-sm">
                Community voluntary blood donor directory built for towns and cities across Tamil
                Nadu. Donor mobile numbers are protected and shared only through verified admin
                coordination.
              </p>
              <p className="text-xs text-zinc-500">
                Tamil Nadu Health Helpline: <span className="font-mono font-medium text-zinc-800">104</span>
                {' · '}
                Ambulance: <span className="font-mono font-medium text-zinc-800">108</span>
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-sm font-semibold text-zinc-900">Directory</h3>
              <ul className="space-y-2 text-sm text-zinc-600">
                <li>
                  <Link to="/find-donors" className="hover:text-zinc-950 transition-colors">
                    Find Donors
                  </Link>
                </li>
                <li>
                  <Link to="/become-donor" className="hover:text-zinc-950 transition-colors">
                    Become a Donor
                  </Link>
                </li>
                <li>
                  <Link to="/request-blood" className="hover:text-zinc-950 transition-colors">
                    Request Blood
                  </Link>
                </li>
                <li>
                  <Link to="/my-requests" className="hover:text-zinc-950 transition-colors">
                    My Request
                  </Link>
                </li>
                <li>
                  <Link to="/camps" className="hover:text-zinc-950 transition-colors">
                    Blood Camps &amp; Banks
                  </Link>
                </li>
                <li>
                  <Link to="/compatibility" className="hover:text-zinc-950 transition-colors">
                    Blood Compatibility
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-sm font-semibold text-zinc-900">Information</h3>
              <ul className="space-y-2 text-sm text-zinc-600">
                <li>
                  <Link to="/about" className="hover:text-zinc-950 transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-zinc-950 transition-colors">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-zinc-950 transition-colors">
                    Contact Desk
                  </Link>
                </li>
                <li>
                  <a
                    href={COORDINATION_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-medium transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Direct
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-sm font-semibold text-zinc-900">Legal</h3>
              <ul className="space-y-2 text-sm text-zinc-600">
                <li>
                  <Link to="/privacy" className="hover:text-zinc-950 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-zinc-950 transition-colors">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-500">
            <p>&copy; {new Date().getFullYear()} UyirBlood Tamil Nadu Network. Voluntary, non-commercial service.</p>
            <p>Serving 20 districts across Tamil Nadu, India</p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Direct Button */}
      <a
        href={COORDINATION_CONTACT.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp directly"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        <MessageCircle className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline">WhatsApp Direct</span>
      </a>

      {/* Mobile Fixed Bottom Tab Bar (56px height — header 56px + bottom bar 56px = 112px, keeping mobile sticky height compact) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200"
      >
        <div className="grid grid-cols-4 h-14">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-red-700' : 'text-zinc-600'
              }`
            }
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/find-donors"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-red-700' : 'text-zinc-600'
              }`
            }
          >
            <Search className="w-5 h-5" />
            <span>Donors</span>
          </NavLink>
          <NavLink
            to="/request-blood"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-red-700' : 'text-zinc-600'
              }`
            }
          >
            <Droplets className="w-5 h-5" />
            <span>Request</span>
          </NavLink>
          <NavLink
            to="/become-donor"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-red-700' : 'text-zinc-600'
              }`
            }
          >
            <HeartHandshake className="w-5 h-5" />
            <span>Donate</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
