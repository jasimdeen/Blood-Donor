export const BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'O+',
  'O-',
  'AB+',
  'AB-',
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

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
    canDonateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-'],
    populationShareTN: '~1.5%',
  },
  {
    bloodGroup: 'O+',
    canDonateTo: ['O+', 'A+', 'B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+'],
    populationShareTN: '~37.0%',
  },
  {
    bloodGroup: 'A-',
    canDonateTo: ['A-', 'A+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A-'],
    populationShareTN: '~1.0%',
  },
  {
    bloodGroup: 'A+',
    canDonateTo: ['A+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+'],
    populationShareTN: '~21.5%',
  },
  {
    bloodGroup: 'B-',
    canDonateTo: ['B-', 'B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-', 'B-'],
    populationShareTN: '~1.5%',
  },
  {
    bloodGroup: 'B+',
    canDonateTo: ['B+', 'AB+'],
    canReceiveFrom: ['O-', 'O+', 'B-', 'B+'],
    populationShareTN: '~30.0%',
  },
  {
    bloodGroup: 'AB-',
    canDonateTo: ['AB-', 'AB+'],
    canReceiveFrom: ['O-', 'A-', 'B-', 'AB-'],
    populationShareTN: '~0.5%',
  },
  {
    bloodGroup: 'AB+',
    canDonateTo: ['AB+'],
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    populationShareTN: '~7.0%',
  },
];

export const EMERGENCY_HELPLINES = [
  { label: 'Tamil Nadu 104 Medical Helpline', number: '104', note: '24x7 State Health & Blood Bank Directory' },
  { label: '108 Emergency Ambulance', number: '108', note: 'Immediate trauma & hospital transfer across Tamil Nadu' },
  { label: 'UyirBlood Coordination Desk', number: '+91 44 2815 4490', note: 'Regional donor verification & request follow-up' },
];
