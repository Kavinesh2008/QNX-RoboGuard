import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Lock, Shield, Sliders, User as UserIcon, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [name, setName] = useState(user?.name || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [simInterval, setSimInterval] = useState(2000);
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    criticalSound: true,
    autoEvaluateQnx: true,
  });
  const [prefSaved, setPrefSaved] = useState(false);

  const [usersList, setUsersList] = useState<User[]>([]);
  const [userMsg, setUserMsg] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('rg_prefs');
    if (saved) {
      try {
        setPrefs(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
    api
      .getSimulatorStatus()
      .then((s) => setSimInterval(s.intervalMs || 2000))
      .catch(() => {});

    if (isAdmin) {
      api
        .getUsers()
        .then((res) => setUsersList(res.users || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    await api.updateProfile({ name });
    await refreshUser();
    setProfileMsg('Profile updated.');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err: any) {
      setPwMsg({ type: 'err', text: err?.message || 'Unable to update password.' });
    }
  };

  const handleSavePrefs = async () => {
    localStorage.setItem('rg_prefs', JSON.stringify(prefs));
    if (isAdmin) {
      await api.setSimulatorInterval(simInterval).catch(() => {});
    }
    setPrefSaved(true);
    setTimeout(() => setPrefSaved(false), 2500);
  };

  const handleRoleChange = async (targetId: string, nextRole: 'admin' | 'operator') => {
    setUserMsg(null);
    try {
      const res = await api.updateUserRole(targetId, nextRole);
      setUsersList((prev) => prev.map((u) => (u._id === targetId ? res.user : u)));
      setUserMsg(`Updated role for ${res.user.email} to ${nextRole.toUpperCase()}.`);
    } catch (err: any) {
      setUserMsg(err?.message || 'Failed to update role.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-xs text-slate-400">
          Operator profile, security credentials, notification preferences{isAdmin ? ', and user role management' : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile */}
        <form onSubmit={handleProfileSave} className="bg-industrial-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <UserIcon className="h-4 w-4 text-[#FF6B1A]" /> Operator Profile
          </div>
          <div>
            <label className="block text-xs text-slate-400">Full Name</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400">Email &amp; Role</label>
            <div className="mt-1 rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-xs text-slate-400">
              {user?.email} · {user?.role?.toUpperCase()}
            </div>
          </div>
          {profileMsg && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> {profileMsg}
            </div>
          )}
          <button
            type="submit"
            className="rounded-xl bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a]"
          >
            Save Profile
          </button>
        </form>

        {/* Password */}
        <form onSubmit={handlePasswordChange} className="bg-industrial-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Lock className="h-4 w-4 text-cyan-400" /> Change Password
          </div>
          <div>
            <label className="block text-xs text-slate-400">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
            />
          </div>
          {pwMsg && (
            <div
              className={`text-xs ${pwMsg.type === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {pwMsg.text}
            </div>
          )}
          <button
            type="submit"
            className="rounded-xl border border-[#222834] bg-[#1A1F29] px-4 py-2 text-xs font-semibold text-white hover:border-cyan-500/50"
          >
            Update Password
          </button>
        </form>

        {/* Notification & System Preferences */}
        <div className="bg-industrial-card rounded-2xl p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="h-4 w-4 text-[#FF6B1A]" /> Notification &amp; System Preferences
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2.5 text-xs text-slate-300">
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={prefs.emailAlerts}
                  onChange={(e) => setPrefs({ ...prefs, emailAlerts: e.target.checked })}
                  className="accent-[#FF6B1A]"
                />
                <Bell className="h-3.5 w-3.5 text-slate-400" /> Enable critical alert notifications
              </label>
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={prefs.criticalSound}
                  onChange={(e) => setPrefs({ ...prefs, criticalSound: e.target.checked })}
                  className="accent-[#FF6B1A]"
                />
                Highlight critical incident audio/visual banner
              </label>
              {isAdmin && (
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={prefs.autoEvaluateQnx}
                    onChange={(e) => setPrefs({ ...prefs, autoEvaluateQnx: e.target.checked })}
                    className="accent-[#FF6B1A]"
                  />
                  Auto-forward critical anomalies to QNX safety adapter
                </label>
              )}
            </div>

            {isAdmin && (
              <div>
                <label className="block text-xs text-slate-400">
                  Simulator Polling Interval (ms) — Admin Only
                </label>
                <input
                  type="number"
                  min={500}
                  max={30000}
                  step={500}
                  value={simInterval}
                  onChange={(e) => setSimInterval(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSavePrefs}
              className="rounded-xl bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a]"
            >
              Save Preferences
            </button>
            {prefSaved && <span className="text-xs text-emerald-400">Preferences saved!</span>}
          </div>
        </div>

        {/* Admin-only User & Role Management */}
        {isAdmin && (
          <div className="bg-industrial-card rounded-2xl p-5 space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Users className="h-4 w-4 text-cyan-400" /> User &amp; Role Management (Admin)
              </div>
              {userMsg && <span className="text-xs text-cyan-400">{userMsg}</span>}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#222834] bg-[#0F1218] text-slate-400 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5 text-right">Change Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222834]">
                  {usersList.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-2.5 font-medium text-white">{u.name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-400">{u.email}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            u.role === 'admin'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-[#FF6B1A]/20 text-[#FF8A47]'
                          }`}
                        >
                          <Shield className="h-3 w-3" /> {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {u._id !== user?._id ? (
                          <button
                            onClick={() =>
                              handleRoleChange(u._id, u.role === 'admin' ? 'operator' : 'admin')
                            }
                            className="rounded-lg border border-[#222834] bg-[#1A1F29] px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-500/50"
                          >
                            {u.role === 'admin' ? 'Set Operator' : 'Promote to Admin'}
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-500">Current User</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
