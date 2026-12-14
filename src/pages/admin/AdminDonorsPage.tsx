import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  BLOOD_GROUP_LABELS,
  DISTRICT_LIST,
  GENDERS,
  TAMIL_NADU_DISTRICTS,
  type BloodGroup,
  type Gender,
} from '../../../shared/constants.ts';
import type { AdminDonor } from '../../../shared/types.ts';
import { api, extractApiError } from '../../services/api.ts';

interface DonorFormState {
  name: string;
  age: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  mobile: string;
  email: string;
  district: string;
  area: string;
  lastDonationDate: string;
  isAvailable: boolean;
  isVerified: boolean;
}

const EMPTY_FORM: DonorFormState = {
  name: '',
  age: '26',
  gender: 'Male',
  bloodGroup: 'O+',
  mobile: '',
  email: '',
  district: 'Chennai',
  area: 'T. Nagar',
  lastDonationDate: '',
  isAvailable: true,
  isVerified: true,
};

export function AdminDonorsPage() {
  const [search, setSearch] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [availableFilter, setAvailableFilter] = useState('');

  const [donors, setDonors] = useState<AdminDonor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DonorFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const modalAreaOptions = useMemo(
    () => TAMIL_NADU_DISTRICTS[form.district] || [],
    [form.district]
  );

  const loadDonors = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get<{ donors: AdminDonor[] }>('/admin/donors', {
        params: {
          search: search.trim() || undefined,
          bloodGroup: bloodGroupFilter || undefined,
          district: districtFilter || undefined,
          available: availableFilter || undefined,
        },
      });
      setDonors(data.donors);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load donors directory.'));
    } finally {
      setLoading(false);
    }
  }, [search, bloodGroupFilter, districtFilter, availableFilter]);

  useEffect(() => {
    loadDonors();
  }, [loadDonors]);

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(donor: AdminDonor) {
    setEditingId(donor._id);
    setForm({
      name: donor.name,
      age: String(donor.age),
      gender: donor.gender,
      bloodGroup: donor.bloodGroup,
      mobile: donor.mobile,
      email: donor.email || '',
      district: donor.district,
      area: donor.area,
      lastDonationDate: donor.lastDonationDate ? donor.lastDonationDate.slice(0, 10) : '',
      isAvailable: donor.isAvailable,
      isVerified: donor.isVerified,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSaveDonor(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
      setFormError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        age: Number(form.age),
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        mobile: form.mobile.trim(),
        email: form.email.trim() || '',
        district: form.district,
        area: form.area.trim(),
        lastDonationDate: form.lastDonationDate || null,
        isAvailable: form.isAvailable,
        isVerified: form.isVerified,
      };

      if (editingId) {
        const { data } = await api.put<{ donor: AdminDonor }>(`/admin/donors/${editingId}`, payload);
        setDonors((prev) => prev.map((d) => (d._id === editingId ? data.donor : d)));
      } else {
        const { data } = await api.post<{ donor: AdminDonor }>('/admin/donors', payload);
        setDonors((prev) => [data.donor, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(extractApiError(err, 'Could not save donor details.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(donor: AdminDonor, field: 'isAvailable' | 'isVerified') {
    try {
      const { data } = await api.put<{ donor: AdminDonor }>(`/admin/donors/${donor._id}`, {
        [field]: !donor[field],
      });
      setDonors((prev) => prev.map((d) => (d._id === donor._id ? data.donor : d)));
    } catch (err) {
      setError(extractApiError(err, 'Could not update donor status.'));
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/admin/donors/${id}`);
      setDonors((prev) => prev.filter((d) => d._id !== id));
    } catch (err) {
      setError(extractApiError(err, 'Could not delete donor.'));
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    setError('');
    try {
      const response = await api.get<Blob>('/admin/donors/export/csv', {
        params: {
          search: search.trim() || undefined,
          bloodGroup: bloodGroupFilter || undefined,
          district: districtFilter || undefined,
        },
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `uyirblood-donors-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export CSV file.'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Donors Management
          </h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Verify voluntary donors, manage availability, edit donation records, and export CSV.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white border border-zinc-300 hover:bg-zinc-50 text-xs font-semibold text-zinc-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Donor
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, full mobile, area, district..."
            className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
          />
        </div>
        <select
          value={bloodGroupFilter}
          onChange={(e) => setBloodGroupFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {BLOOD_GROUP_LABELS[bg]}
            </option>
          ))}
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Districts</option>
          {DISTRICT_LIST.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={availableFilter}
          onChange={(e) => setAvailableFilter(e.target.value)}
          className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
        >
          <option value="">All Availability</option>
          <option value="true">Available Only</option>
          <option value="false">Unavailable Only</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Donors Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3 px-4">Donor &amp; Full Mobile</th>
                <th className="py-3 px-4">Group</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Eligibility</th>
                <th className="py-3 px-4">Verified</th>
                <th className="py-3 px-4">Available</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-zinc-500">
                    Loading donors...
                  </td>
                </tr>
              ) : donors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-zinc-500">
                    No donors found matching these filters.
                  </td>
                </tr>
              ) : (
                donors.map((d) => (
                  <tr key={d._id} className="hover:bg-zinc-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-zinc-950">
                        {d.name}{' '}
                        <span className="font-normal text-xs text-zinc-500">
                          ({d.age}, {d.gender})
                        </span>
                      </p>
                      <a
                        href={`tel:${d.mobile}`}
                        className="text-xs font-mono tabular-nums text-zinc-600 hover:text-red-700"
                      >
                        {d.mobile}
                      </a>
                    </td>
                    <td className="py-3 px-4 font-display font-bold text-red-700">
                      {d.bloodGroup}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-medium text-zinc-900">{d.area}</p>
                      <p className="text-zinc-500">{d.district}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          d.eligibility.isEligible
                            ? 'font-semibold text-green-700'
                            : 'font-medium text-amber-700'
                        }
                      >
                        {d.eligibility.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(d, 'isVerified')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                          d.isVerified
                            ? 'bg-green-50 border-green-200 text-green-800'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {d.isVerified ? 'Verified' : 'Verify'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(d, 'isAvailable')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                          d.isAvailable
                            ? 'bg-zinc-900 border-zinc-900 text-white'
                            : 'bg-white border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                        }`}
                      >
                        {d.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(d)}
                          aria-label={`Edit ${d.name}`}
                          className="p-1.5 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(d._id)}
                          aria-label={`Delete ${d.name}`}
                          className="p-1.5 text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Donor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                {editingId ? 'Edit Donor Record' : 'Add New Donor'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close donor modal"
                className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDonor} className="p-5 space-y-4">
              {formError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Age *</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      required
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-zinc-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Gender *</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                      className="w-full px-2.5 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300 bg-white"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Blood Group *</label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value as BloodGroup })}
                    className="w-full px-3 py-2 min-h-[40px] text-sm font-semibold rounded-lg border border-zinc-300 bg-white"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {BLOOD_GROUP_LABELS[bg]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Mobile *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={form.mobile}
                    onChange={(e) =>
                      setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })
                    }
                    className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-zinc-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">District *</label>
                  <select
                    value={form.district}
                    onChange={(e) => {
                      const nextD = e.target.value;
                      setForm({
                        ...form,
                        district: nextD,
                        area: (TAMIL_NADU_DISTRICTS[nextD] || [])[0] || '',
                      });
                    }}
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
                    list="tn-modal-areas"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
                  />
                  <datalist id="tn-modal-areas">
                    {modalAreaOptions.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Last Donation Date
                  </label>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.lastDonationDate}
                    onChange={(e) => setForm({ ...form, lastDonationDate: e.target.value })}
                    className="w-full px-3 py-2 min-h-[40px] text-sm rounded-lg border border-zinc-300"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-zinc-800 py-2">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                    className="w-4 h-4 accent-red-700"
                  />
                  Available
                </label>
                <label className="flex items-center gap-2 text-sm text-zinc-800 py-2">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                    className="w-4 h-4 accent-red-700"
                  />
                  Verified
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Donor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
