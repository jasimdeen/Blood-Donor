import React, { useState } from 'react';
import type { AdminProfile } from '../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api, extractApiError } from '../../services/api.ts';

export function AdminProfilePage() {
  const { admin, updateAdmin } = useAuth();

  const [name, setName] = useState(admin?.name || '');
  const [email, setEmail] = useState(admin?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setProfileSaving(true);
    try {
      const { data } = await api.put<{ admin: AdminProfile; token: string }>('/admin/profile', {
        name: name.trim(),
        email: email.trim(),
      });
      updateAdmin(data.admin, data.token);
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(extractApiError(err, 'Unable to update profile.'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');

    if (newPassword.length < 8) {
      setPasswordErr('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErr('New password and confirmation do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await api.put('/admin/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg('Password updated successfully.');
    } catch (err) {
      setPasswordErr(extractApiError(err, 'Unable to update password.'));
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
          Admin Profile &amp; Security
        </h1>
        <p className="text-sm text-zinc-600 mt-0.5">
          Update your coordinator display name, login email, and password.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleUpdateProfile}
          className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-zinc-950">Coordinator Profile</h2>
          {profileErr && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-xs text-green-800">
              {profileMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <button
            type="submit"
            disabled={profileSaving}
            className="px-5 py-2.5 min-h-[42px] bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {profileSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-zinc-950">Change Password</h2>
          {passwordErr && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {passwordErr}
            </div>
          )}
          {passwordMsg && (
            <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-xs text-green-800">
              {passwordMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-zinc-300"
            />
          </div>
          <button
            type="submit"
            disabled={passwordSaving}
            className="px-5 py-2.5 min-h-[42px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {passwordSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
