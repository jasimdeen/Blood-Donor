import { Download, ShieldCheck } from 'lucide-react';
import { formatShortDate, type PublicDonor } from '../../shared/types.ts';

interface DonorIdCardProps {
  donor: PublicDonor;
}

function downloadDonorCardPng(donor: PublicDonor) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top red accent bar
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(0, 0, canvas.width, 16);

  // Brand title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('Uyir', 48, 76);
  const uyirW = ctx.measureText('Uyir').width;
  ctx.fillStyle = '#EF4444';
  ctx.fillText('Blood', 48 + uyirW, 76);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '18px sans-serif';
  ctx.fillText('TAMIL NADU VOLUNTARY BLOOD DONOR CARD', 48, 108);

  // Blood group badge
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.roundRect(690, 48, 162, 110, 18);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(donor.bloodGroup, 771, 116);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, 180);
  ctx.lineTo(852, 180);
  ctx.stroke();

  // Donor details
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '16px sans-serif';
  ctx.fillText('DONOR NAME', 48, 224);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(donor.name.slice(0, 32), 48, 266);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '16px sans-serif';
  ctx.fillText('TOWN & DISTRICT', 48, 326);
  ctx.fillStyle = '#E4E4E7';
  ctx.font = '24px sans-serif';
  ctx.fillText(`${donor.area}, ${donor.district}`, 48, 360);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '16px sans-serif';
  ctx.fillText('PROTECTED CONTACT', 520, 326);
  ctx.fillStyle = '#E4E4E7';
  ctx.font = '24px monospace';
  ctx.fillText(donor.maskedMobile, 520, 360);

  // Footer status
  ctx.fillStyle = '#27272A';
  ctx.beginPath();
  ctx.roundRect(48, 408, 804, 72, 12);
  ctx.fill();

  ctx.fillStyle = donor.eligibility.isEligible ? '#4ADE80' : '#FBBF24';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    `Status: ${donor.isAvailable ? 'Available' : 'Unavailable'} · ${donor.eligibility.label}`,
    72,
    451
  );

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '15px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`Joined ${formatShortDate(donor.createdAt)}`, 830, 450);

  const link = document.createElement('a');
  link.download = `uyirblood-donor-card-${donor.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function DonorIdCard({ donor }: DonorIdCardProps) {
  return (
    <div className="rounded-2xl bg-zinc-950 text-white border border-zinc-800 p-5 sm:p-6 space-y-5 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-lg font-bold tracking-tight">
            Uyir<span className="text-red-500">Blood</span>
          </p>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400 mt-0.5">
            Voluntary Donor Card
          </p>
        </div>
        <span className="px-3.5 py-2 rounded-xl bg-red-700 font-display text-xl font-bold text-white shrink-0">
          {donor.bloodGroup}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-800">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Donor Name</p>
          <p className="text-base font-semibold text-white mt-0.5">{donor.name}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Location</p>
          <p className="text-sm text-zinc-200 mt-0.5">
            {donor.area}, {donor.district}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Masked Mobile</p>
          <p className="text-sm font-mono text-zinc-200 mt-0.5">{donor.maskedMobile}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Status</p>
          <p className="text-xs text-emerald-400 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {donor.isAvailable ? 'Available' : 'Paused'} · {donor.eligibility.label}
            </span>
          </p>
        </div>
      </div>

      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-mono text-zinc-400">
          ID: {donor._id.slice(0, 8).toUpperCase()}
        </span>
        <button
          type="button"
          onClick={() => downloadDonorCardPng(donor)}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-semibold transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download Donor Card (PNG)
        </button>
      </div>
    </div>
  );
}
