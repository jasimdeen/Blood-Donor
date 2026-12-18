export const BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'O+',
  'O-',
  'AB+',
  'AB-',
  'A1+',
  'A1-',
  'A2+',
  'A2-',
  'A1B+',
  'A1B-',
  'A2B+',
  'A2B-',
  'Oh+',
  'Oh-',
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const BLOOD_GROUP_LABELS: Record<BloodGroup, string> = {
  'A+': 'A+',
  'A-': 'A-',
  'B+': 'B+',
  'B-': 'B-',
  'O+': 'O+',
  'O-': 'O-',
  'AB+': 'AB+',
  'AB-': 'AB-',
  'A1+': 'A1+',
  'A1-': 'A1-',
  'A2+': 'A2+',
  'A2-': 'A2-',
  'A1B+': 'A1B+',
  'A1B-': 'A1B-',
  'A2B+': 'A2B+',
  'A2B-': 'A2B-',
  'Oh+': 'Oh+ (Bombay +)',
  'Oh-': 'Oh- (Bombay -)',
};

export const URGENCY_LEVELS = ['Normal', 'Urgent', 'Critical'] as const;
export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

export const REQUEST_STATUSES = [
  'Pending',
  'Contacted',
  'Fulfilled',
  'Rejected',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const GENDERS = ['Male', 'Female', 'Other'] as const;
export type Gender = (typeof GENDERS)[number];

export const TAMIL_NADU_DISTRICTS: Record<string, string[]> = {
  Chennai: ['T. Nagar', 'Anna Nagar', 'Adyar', 'Tambaram', 'Velachery', 'Porur', 'Guindy'],
  Coimbatore: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Pollachi', 'Mettupalayam', 'Singanallur'],
  Madurai: ['Anna Nagar', 'KK Nagar', 'Tirumangalam', 'Melur', 'Usilampatti', 'Simmakkal'],
  Tiruchirappalli: ['Thillai Nagar', 'Srirangam', 'Woraiyur', 'Manapparai', 'Lalgudi'],
  Salem: ['Fairlands', 'Hasthampatti', 'Attur', 'Mettur', 'Omalur'],
  Tirunelveli: ['Palayamkottai', 'Pettai', 'Ambasamudram', 'Vallioor', 'Cheranmahadevi'],
  Thanjavur: ['Medical College Road', 'Kumbakonam', 'Pattukkottai', 'Orathanadu'],
  Erode: ['Perundurai', 'Gobichettipalayam', 'Bhavani', 'Sathyamangalam'],
  Vellore: ['Katpadi', 'Gandhi Nagar', 'Gudiyatham', 'Ambur', 'Vaniyambadi'],
  Tiruppur: ['Avinashi', 'Udumalaipettai', 'Dharapuram', 'Palladam'],
  Dindigul: ['Palani', 'Oddanchatram', 'Natham', 'Kodaikanal'],
  Thoothukudi: ['Kovilpatti', 'Tiruchendur', 'Kayalpattinam', 'Sathankulam'],
  Kanyakumari: ['Nagercoil', 'Marthandam', 'Colachel', 'Padmanabhapuram'],
  Cuddalore: ['Chidambaram', 'Neyveli', 'Panruti', 'Vriddhachalam'],
  Villupuram: ['Tindivanam', 'Gingee', 'Vikravandi', 'Ulundurpet'],
  Karur: ['Kulithalai', 'Aravakurichi', 'Krishnarayapuram', 'Pugalur'],
  Namakkal: ['Rasipuram', 'Tiruchengode', 'Paramathi Velur', 'Komarapalayam'],
  Virudhunagar: ['Sivakasi', 'Rajapalayam', 'Srivilliputhur', 'Aruppukkottai'],
  Sivaganga: ['Karaikudi', 'Devakottai', 'Manamadurai', 'Tiruppattur'],
  Pudukkottai: ['Aranthangi', 'Alangudi', 'Illuppur', 'Ponnamaravathi'],
};

export const DISTRICT_LIST = Object.keys(TAMIL_NADU_DISTRICTS).sort();

export const ALL_AREAS = Array.from(
  new Set(Object.values(TAMIL_NADU_DISTRICTS).flat())
).sort();

export interface CompatibilityRow {
  bloodGroup: BloodGroup;
  canDonateTo: BloodGroup[];
  canReceiveFrom: BloodGroup[];
  populationShareTN: string;
}

export const BLOOD_COMPATIBILITY_CHART: CompatibilityRow[] = [
  {
    bloodGroup: 'O-',
    canDonateTo: ['O-', 'O+', 'A-', 'A+', 'A1-', 'A1+', 'A2-', 'A2+', 'B-', 'B+', 'AB-', 'AB+', 'A1B-', 'A1B+', 'A2B-', 'A2B+'],
    canReceiveFrom: ['O-'],
    populationShareTN: '~1.5%',
  },
  {
    bloodGroup: 'O+',
    canDonateTo: ['O+', 'A+', 'A1+', 'A2+', 'B+', 'AB+', 'A1B+', 'A2B+'],
    canReceiveFrom: ['O-', 'O+'],
    populationShareTN: '~37.0%',
  },
  {
    bloodGroup: 'A-',
    canDonateTo: ['A-', 'A+', 'A1-', 'A1+', 'AB-', 'AB+', 'A1B-', 'A1B+'],
    canReceiveFrom: ['O-', 'A-', 'A1-', 'A2-'],
    populationShareTN: '~1.0%',
  },
  {
    bloodGroup: 'A+',
    canDonateTo: ['A+', 'A1+', 'AB+', 'A1B+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'A1-', 'A1+', 'A2-', 'A2+'],
    populationShareTN: '~21.5%',
  },
  {
    bloodGroup: 'A1-',
    canDonateTo: ['A1-', 'A1+', 'A-', 'A+', 'A1B-', 'A1B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A-', 'A1-', 'A2-'],
    populationShareTN: '~0.8%',
  },
  {
    bloodGroup: 'A1+',
    canDonateTo: ['A1+', 'A+', 'A1B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'A1-', 'A1+', 'A2-', 'A2+'],
    populationShareTN: '~17.2%',
  },
  {
    bloodGroup: 'A2-',
    canDonateTo: ['A2-', 'A2+', 'A1-', 'A1+', 'A-', 'A+', 'A2B-', 'A2B+', 'A1B-', 'A1B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A2-'],
    populationShareTN: '~0.2%',
  },
  {
    bloodGroup: 'A2+',
    canDonateTo: ['A2+', 'A1+', 'A+', 'A2B+', 'A1B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'A2-', 'A2+'],
    populationShareTN: '~4.3%',
  },
  {
    bloodGroup: 'B-',
    canDonateTo: ['B-', 'B+', 'AB-', 'AB+', 'A1B-', 'A1B+', 'A2B-', 'A2B+'],
    canReceiveFrom: ['O-', 'B-'],
    populationShareTN: '~1.5%',
  },
  {
    bloodGroup: 'B+',
    canDonateTo: ['B+', 'AB+', 'A1B+', 'A2B+'],
    canReceiveFrom: ['O-', 'O+', 'B-', 'B+'],
    populationShareTN: '~30.0%',
  },
  {
    bloodGroup: 'AB-',
    canDonateTo: ['AB-', 'AB+', 'A1B-', 'A1B+'],
    canReceiveFrom: ['O-', 'A-', 'A1-', 'A2-', 'B-', 'AB-', 'A1B-', 'A2B-'],
    populationShareTN: '~0.5%',
  },
  {
    bloodGroup: 'AB+',
    canDonateTo: ['AB+', 'A1B+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'A1-', 'A1+', 'A2-', 'A2+', 'B-', 'B+', 'AB-', 'AB+', 'A1B-', 'A1B+', 'A2B-', 'A2B+'],
    populationShareTN: '~7.0%',
  },
  {
    bloodGroup: 'A1B-',
    canDonateTo: ['A1B-', 'A1B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A-', 'A1-', 'A2-', 'B-', 'AB-', 'A1B-', 'A2B-'],
    populationShareTN: '~0.4%',
  },
  {
    bloodGroup: 'A1B+',
    canDonateTo: ['A1B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'A1-', 'A1+', 'A2-', 'A2+', 'B-', 'B+', 'AB-', 'AB+', 'A1B-', 'A1B+', 'A2B-', 'A2B+'],
    populationShareTN: '~5.6%',
  },
  {
    bloodGroup: 'A2B-',
    canDonateTo: ['A2B-', 'A2B+', 'A1B-', 'A1B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A2-', 'B-', 'A2B-'],
    populationShareTN: '~0.1%',
  },
  {
    bloodGroup: 'A2B+',
    canDonateTo: ['A2B+', 'A1B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'A2-', 'A2+', 'B-', 'B+', 'A2B-', 'A2B+'],
    populationShareTN: '~1.4%',
  },
  {
    bloodGroup: 'Oh-',
    canDonateTo: ['Oh-', 'Oh+'],
    canReceiveFrom: ['Oh-'],
    populationShareTN: '<0.01%',
  },
  {
    bloodGroup: 'Oh+',
    canDonateTo: ['Oh+'],
    canReceiveFrom: ['Oh-', 'Oh+'],
    populationShareTN: '<0.01%',
  },
];

export const COORDINATION_CONTACT = {
  phoneDisplay: '+91 82700 10306',
  phoneHref: 'tel:+918270010306',
  whatsappNumber: '918270010306',
  whatsappUrl:
    'https://wa.me/918270010306?text=Hello%20UyirBlood%20Coordination%20Desk%2C%20I%20need%20assistance%20regarding%20blood%20donation.',
  email: 'deenbuhari950@gmail.com',
  address:
    'Digisailor, 97G/4C/1, 1st Floor, PSS Jayam Towers, Ayyappan Nagar 1st St, Teachers Colony, Kandhasamypuram, Thoothukudi, Tamil Nadu 628008',
};

export const EMERGENCY_HELPLINES = [
  { label: 'Tamil Nadu 104 Medical Helpline', number: '104', note: '24x7 State Health & Blood Bank Directory' },
  { label: '108 Emergency Ambulance', number: '108', note: 'Immediate trauma & hospital transfer across Tamil Nadu' },
  { label: 'UyirBlood Coordination Desk', number: COORDINATION_CONTACT.phoneDisplay, note: 'Regional donor verification & request follow-up' },
];

export function getCompatibleDonorGroups(targetBloodGroup: BloodGroup): BloodGroup[] {
  const row = BLOOD_COMPATIBILITY_CHART.find((r) => r.bloodGroup === targetBloodGroup);
  if (!row) return [targetBloodGroup];
  const rest = row.canReceiveFrom.filter((g) => g !== targetBloodGroup);
  return [targetBloodGroup, ...rest];
}

export interface BloodBankDirectoryEntry {
  name: string;
  district: string;
  town: string;
  phone: string;
  type: 'Government' | 'Medical College' | 'Voluntary';
  hours: string;
}

export const TN_GOVERNMENT_BLOOD_BANKS: BloodBankDirectoryEntry[] = [
  {
    name: 'Rajiv Gandhi Government General Hospital Blood Bank',
    district: 'Chennai',
    town: 'Park Town',
    phone: '044-25305000',
    type: 'Government',
    hours: '24x7',
  },
  {
    name: 'Government Stanley Medical College Blood Bank',
    district: 'Chennai',
    town: 'Royapuram',
    phone: '044-25281351',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Coimbatore Medical College Hospital Blood Bank',
    district: 'Coimbatore',
    town: 'Town Hall',
    phone: '0422-2301393',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Government Rajaji Hospital Blood Bank',
    district: 'Madurai',
    town: 'Goripalayam',
    phone: '0452-2532535',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Mahatma Gandhi Memorial Govt. Hospital Blood Bank',
    district: 'Tiruchirappalli',
    town: 'Puthur',
    phone: '0431-2771464',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Government Mohan Kumaramangalam Medical College Blood Bank',
    district: 'Salem',
    town: 'Fort Main Road',
    phone: '0427-2210566',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Tirunelveli Medical College Hospital Blood Bank',
    district: 'Tirunelveli',
    town: 'High Ground',
    phone: '0462-2572733',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Thoothukudi Government Medical College Hospital Blood Bank',
    district: 'Thoothukudi',
    town: 'Kamaraj Nagar',
    phone: '0461-2320263',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Christian Medical College (CMC) Blood Bank',
    district: 'Vellore',
    town: 'Ida Scudder Road',
    phone: '0416-2282010',
    type: 'Voluntary',
    hours: '24x7',
  },
  {
    name: 'Thanjavur Medical College Hospital Blood Bank',
    district: 'Thanjavur',
    town: 'Medical College Road',
    phone: '04362-240024',
    type: 'Medical College',
    hours: '24x7',
  },
  {
    name: 'Erode District Headquarters Hospital Blood Bank',
    district: 'Erode',
    town: 'EVN Road',
    phone: '0424-2263450',
    type: 'Government',
    hours: '24x7',
  },
  {
    name: 'Kanyakumari Government Medical College Blood Bank',
    district: 'Kanyakumari',
    town: 'Asaripallam',
    phone: '04652-223201',
    type: 'Medical College',
    hours: '24x7',
  },
];
