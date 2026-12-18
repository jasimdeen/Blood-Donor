import { formatShortDate } from '../../shared/types.ts';

interface EmergencyShareInput {
  bloodGroup: string;
  units: number;
  receiverName: string;
  hospital: string;
  area: string;
  district: string;
  urgency: string;
  requiredDate?: string;
}

export function buildEmergencyWhatsAppUrl(req: EmergencyShareInput): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://uyirblood-b19ed.web.app';
  const findUrl = `${origin}/find-donors?bloodGroup=${encodeURIComponent(req.bloodGroup)}&district=${encodeURIComponent(req.district)}`;
  const datePart = req.requiredDate ? ` by ${formatShortDate(req.requiredDate)}` : '';

  const text = [
    `*URGENT BLOOD NEEDED (${req.urgency.toUpperCase()})*`,
    `Blood Group: *${req.bloodGroup}* (${req.units} unit${req.units > 1 ? 's' : ''})`,
    `Patient: ${req.receiverName}`,
    `Hospital: ${req.hospital}`,
    `Location: ${req.area}, ${req.district}${datePart}`,
    ``,
    `Find or donate via UyirBlood: ${findUrl}`,
  ].join('\n');

  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
