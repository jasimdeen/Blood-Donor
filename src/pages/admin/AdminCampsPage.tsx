import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { DISTRICT_LIST, TAMIL_NADU_DISTRICTS } from '../../../shared/constants.ts';
import { formatShortDate, type BloodCampRecord } from '../../../shared/types.ts';
import { api, extractApiError } from '../../services/api.ts';

export function AdminCampsPage() {
  const [camps, setCamps] = useState<BloodCampRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [venue, setVenue] = useState('');
  const [district, setDistrict] = useState('Chennai');
  const [area, setArea] = useState(TAMIL_NADU_DISTRICTS.Chennai[0]);
  const [campDate, setCampDate] = useState(new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('9:00 AM - 2:00 PM');
  const [contactMobile, setContactMobile] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCamps = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get<{ camps: BloodCampRecord[] }>('/admin/camps');
      setCamps(data.camps || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load blood camps.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCamps();
  }, [loadCamps]);

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    const list = TAMIL_NADU_DISTRICTS[nextDistrict] || [];
    setArea(list[0] || '');
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^[6-9]\d{9}$/.test(contactMobile.trim())) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post<{ camp: BloodCampRecord }>('/admin/camps', {
        title: title.trim(),
        organizer: organizer.trim(),
        venue: venue.trim(),
        area: area.trim(),
        district,
        campDate,
        timeSlot: timeSlot.trim(),
        contactMobile: contactMobile.trim(),
        isActive: true,
      });
      setCamps((prev) => [...prev, data.camp]);
      setTitle('');
      setOrganizer('');
      setVenue('');
      setContactMobile('');
    } catch (err) {
      setError(extractApiError(err, 'Could not create blood camp.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(camp: BloodCampRecord) {
    try {
      const { data } = await api.patch<{ camp: BloodCampRecord }>(`/admin/camps/${camp._id}`, {
        isActive: !camp.isActive,
      });
      setCamps((prev) => prev.map((c) => (c._id === camp._id ? data.camp : c)));
    } catch (err) {
      setError(extractApiError(err, 'Failed to update camp status.'));
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/admin/camps/${id}`);
      setCamps((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete blood camp.'));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
          Blood Donation Camps
        </h1>
        <p className="text-sm text-zinc-600 mt-0.5">
          Publish and manage upcoming voluntary blood donation camps across Tamil Nadu.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Add Camp Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-base font-bold text-zinc-950 flex items-center gap-2">
          <Plus className="w-4 h-4 text-red-700" />
          Publish New Camp
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Camp Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. NSS Mega Blood Donation Camp"
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Organizer *</label>
            <input
              type="text"
              required
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              placeholder="e.g. Rotary Club / College NSS"
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Venue *</label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Main Auditorium"
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">District *</label>
            <select
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white"
            >
              {DISTRICT_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Area / Town *</label>
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Organizer Mobile *
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              value={contactMobile}
              onChange={(e) => setContactMobile(e.target.value.replace(/\D/g, ''))}
              placeholder="10-digit mobile"
              className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Camp Date *</label>
            <input
              type="date"
              required
              value={campDate}
              onChange={(e) => setCampDate(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Time Slot *</label>
            <input
              type="text"
              required
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 min-h-[40px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {saving ? 'Publishing...' : 'Publish Camp'}
            </button>
          </div>
        </div>
      </form>

      {/* Camps List */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3 px-4">Camp &amp; Organizer</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-500">
                    Loading camps...
                  </td>
                </tr>
              ) : camps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-500">
                    <Calendar className="w-5 h-5 mx-auto mb-1 text-zinc-400" />
                    No camps published yet.
                  </td>
                </tr>
              ) : (
                camps.map((c) => (
                  <tr key={c._id} className="hover:bg-zinc-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-zinc-950">{c.title}</p>
                      <p className="text-xs text-zinc-500">{c.organizer}</p>
                    </td>
                    <td className="py-3 px-4 text-zinc-700">
                      <p>{c.venue}</p>
                      <p className="text-xs text-zinc-500">
                        {c.area}, {c.district}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-700">
                      <p>{formatShortDate(c.campDate)}</p>
                      <p className="text-zinc-500">{c.timeSlot}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-700">{c.contactMobile}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => void handleToggle(c)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          c.isActive
                            ? 'bg-green-50 text-green-800 border border-green-200'
                            : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                        }`}
                      >
                        {c.isActive ? 'Published' : 'Hidden'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(c._id)}
                        aria-label={`Delete ${c.title}`}
                        className="p-2 text-zinc-500 hover:text-red-700 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
