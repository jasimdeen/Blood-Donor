import React, { createContext, useCallback, useContext, useState } from 'react';

export type AppLanguage = 'en' | 'ta';

const TRANSLATIONS = {
  en: {
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.findDonors': 'Find Donors',
    'nav.becomeDonor': 'Become a Donor',
    'nav.myRequests': 'My Request',
    'nav.camps': 'Camps',
    'nav.compatibility': 'Compatibility',
    'nav.contact': 'Contact',
    'nav.requestBlood': 'Request Blood',
    'hero.eyebrow': 'Tamil Nadu Voluntary Blood Donor Network',
    'hero.title': 'Find verified blood donors in your own town when every hour counts.',
    'hero.subtitle':
      'Search eligible donors across 20 Tamil Nadu districts and send urgent requests straight to our regional coordinators. Donor phone numbers stay private until an admin confirms availability.',
    'hero.ctaFind': 'Find Donors Now',
    'hero.ctaRequest': 'Request Blood',
    'stats.registered': 'Registered Donors',
    'stats.available': 'Available Donors',
    'stats.eligible': 'Eligible Today',
    'stats.fulfilled': 'Requests Fulfilled',
    'home.bloodGroupsTitle': 'Donors by Blood Group',
    'home.bloodGroupsSub': 'Select a blood group to view verified local donors in your town or district.',
    'home.browseAll': 'Browse full directory',
    'find.title': 'Find Blood Donors',
    'find.subtitle':
      'Filter donors by district, town, blood group, and compatibility. Mobile numbers are masked for privacy — click Send Request and our admin coordinator will reach the donor for you.',
    'find.compatible': 'Include compatible groups',
    'find.availableOnly': 'Available only',
    'camps.title': 'Blood Donation Camps & Blood Banks',
    'camps.subtitle':
      'Discover upcoming voluntary blood donation camps and 24x7 government and medical college blood banks across Tamil Nadu.',
  },
  ta: {
    'nav.home': 'முகப்பு',
    'nav.about': 'எங்களைப் பற்றி',
    'nav.findDonors': 'கொடையாளர் தேடு',
    'nav.becomeDonor': 'தானம் செய்ய',
    'nav.myRequests': 'என் கோரிக்கை',
    'nav.camps': 'முகாம்கள்',
    'nav.compatibility': 'பொருத்தம்',
    'nav.contact': 'தொடர்பு',
    'nav.requestBlood': 'இரத்தம் தேவை',
    'hero.eyebrow': 'தமிழ்நாடு தன்னார்வ இரத்த தான வலையமைப்பு',
    'hero.title': 'அவசர நேரத்தில் உங்கள் ஊரிலேயே சரிபார்க்கப்பட்ட இரத்த கொடையாளர்களை உடனே கண்டறியுங்கள்.',
    'hero.subtitle':
      'தமிழ்நாட்டின் 20 மாவட்டங்களில் உள்ள தகுதியான கொடையாளர்களைத் தேடி எங்கள் ஒருங்கிணைப்பாளர்களுக்கு அவசர கோரிக்கை அனுப்புங்கள். கொடையாளர் எண்கள் பாதுகாக்கப்படுகின்றன.',
    'hero.ctaFind': 'கொடையாளர்களைத் தேடுங்கள்',
    'hero.ctaRequest': 'இரத்தம் கோருங்கள்',
    'stats.registered': 'பதிவு செய்த கொடையாளர்கள்',
    'stats.available': 'தற்போது தயாராக உள்ளவர்கள்',
    'stats.eligible': 'இன்று தகுதியானவர்கள்',
    'stats.fulfilled': 'நிறைவேற்றப்பட்ட கோரிக்கைகள்',
    'home.bloodGroupsTitle': 'இரத்த வகை வாரியான கொடையாளர்கள்',
    'home.bloodGroupsSub': 'உங்கள் ஊர் அல்லது மாவட்டத்தில் உள்ள கொடையாளர்களைப் பார்க்க இரத்த வகையைத் தேர்ந்தெடுக்கவும்.',
    'home.browseAll': 'முழு பட்டியலைப் பார்க்க',
    'find.title': 'இரத்த கொடையாளர்களைத் தேடுங்கள்',
    'find.subtitle':
      'மாவட்டம், ஊர், இரத்த வகை மற்றும் பொருத்தமான வகைகள் அடிப்படையில் தேடுங்கள். தனியுரிமைக்காக கைபேசி எண்கள் மறைக்கப்பட்டுள்ளன.',
    'find.compatible': 'பொருத்தமான இரத்த வகைகளையும் சேர்',
    'find.availableOnly': 'தயாராக உள்ளவர்கள் மட்டும்',
    'camps.title': 'இரத்த தான முகாம்கள் & இரத்த வங்கிகள்',
    'camps.subtitle':
      'தமிழ்நாட்டில் நடைபெறும் தன்னார்வ இரத்த தான முகாம்கள் மற்றும் 24x7 அரசு மருத்துவக் கல்லூரி இரத்த வங்கிகளைப் பாருங்கள்.',
  },
} as const;

export type TranslationKey = keyof (typeof TRANSLATIONS)['en'];

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = 'uyirblood_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ta' : 'en');
  }, [lang, setLang]);

  const t = useCallback(
    (key: TranslationKey): string => {
      return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key];
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
