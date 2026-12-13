import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Motor } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface MotorFormState {
  motorId: string;
  name: string;
  type: string;
  location: string;
  description: string;
  status: string;
  vibrationMax: number;
  temperatureMax: number;
  speedMin: number;
  speedMax: number;
  currentMax: number;
}

const EMPTY_FORM: MotorFormState = {
  motorId: '',
  name: '',
  type: 'AC Brushless Servo',
  location: '',
  description: '',
  status: 'OFFLINE',
  vibrationMax: 4.5,
  temperatureMax: 75,
  speedMin: 900,
  speedMax: 1850,
  currentMax: 20,
};

export const DeviceManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [motors, setMotors] = useState<Motor[]>([]);
  const [viewMotor, setViewMotor] = useState<Motor | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MotorFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Motor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMotors = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getMotors({ status: statusFilter, search });
      setMotors(res.motors || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load motors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMotors();
  }, [statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (m: Motor) => {
    setEditingId(m.motorId);
    setForm({
      motorId: m.motorId,
      name: m.name,
      type: m.type,
      location: m.location,
      description: m.description || '',
      status: m.status,
      vibrationMax: m.thresholds?.vibrationMax ?? 4.5,
      temperatureMax: m.thresholds?.temperatureMax ?? 75,
      speedMin: m.thresholds?.speedMin ?? 900,
      speedMax: m.thresholds?.speedMax ?? 1850,
      currentMax: m.thresholds?.currentMax ?? 20,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        motorId: form.motorId.trim().toUpperCase(),
        name: form.name.trim(),
        type: form.type.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        status: form.status,
        thresholds: {
          vibrationMax: Number(form.vibrationMax),
          temperatureMax: Number(form.temperatureMax),
          speedMin: Number(form.speedMin),
          speedMax: Number(form.speedMax),
          currentMax: Number(form.currentMax),
        },
      };

      if (editingId) {
        await api.updateMotor(editingId, payload);
      } else {
        await api.createMotor(payload);
      }
      setModalOpen(false);
      fetchMotors();
    } catch (err: any) {
      setFormError(err?.message || 'Unable to save motor.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteMotor(deleteTarget.motorId);
      setDeleteTarget(null);
      fetchMotors();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete motor.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Asset Management</h1>
          <p className="text-xs text-slate-400">
            Motor asset registry, installation metadata, and safety threshold configuration
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="glow-orange-sm inline-flex items-center gap-2 rounded-xl bg-[#FF6B1A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff7f3a]"
          >
            <Plus className="h-4 w-4" /> Register Motor
          </button>
        )}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchMotors()}
            placeholder="Search by Motor ID, name, or location (press Enter)..."
            className="w-full rounded-xl border border-[#222834] bg-[#141820] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#FF6B1A] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-sm text-slate-200 focus:border-[#FF6B1A] focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="HEALTHY">Healthy</option>
          <option value="WARNING">Warning</option>
          <option value="CRITICAL">Critical</option>
          <option value="OFFLINE">Offline</option>
        </select>
        <button
          onClick={fetchMotors}
          className="rounded-xl border border-[#222834] bg-[#141820] px-4 py-2 text-sm font-medium text-slate-200 hover:border-[#FF6B1A]/50"
        >
          Search
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-industrial-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#222834] bg-[#0F1218] text-xs font-semibold text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Motor ID</th>
                <th className="px-4 py-3">Name &amp; Type</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3">Installed</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222834]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    Loading motor registry...
                  </td>
                </tr>
              ) : motors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    No motors match your filter criteria.
                  </td>
                </tr>
              ) : (
                motors.map((m) => (
                  <tr key={m.motorId} className="hover:bg-[#181D26]/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#FF6B1A]">
                      {m.motorId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.type}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{m.location}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-white">
                      {m.latestReading && m.healthScore != null ? `${m.healthScore}%` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {new Date(m.installationDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setViewMotor(m)}
                          className="rounded-lg border border-[#222834] bg-[#1A1F29] px-2 py-1 text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
                          title="Asset Details"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => navigate(`/app/monitoring?motor=${m.motorId}`)}
                          className="rounded-lg border border-[#222834] bg-[#1A1F29] p-1.5 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
                          title="View Live Telemetry"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEditModal(m)}
                              className="rounded-lg border border-[#222834] bg-[#1A1F29] p-1.5 text-slate-300 hover:border-[#FF6B1A]/50 hover:text-white"
                              title="Edit Motor"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(m)}
                              className="rounded-lg border border-[#222834] bg-[#1A1F29] p-1.5 text-slate-300 hover:border-red-500/50 hover:text-red-400"
                              title="Remove Motor"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#222834] bg-[#141820] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingId ? `Edit Motor ${editingId}` : 'Register New Motor'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Motor ID *</label>
                  <input
                    required
                    disabled={!!editingId}
                    value={form.motorId}
                    onChange={(e) => setForm({ ...form, motorId: e.target.value })}
                    placeholder="MTR-106"
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                  >
                    <option value="HEALTHY">HEALTHY</option>
                    <option value="WARNING">WARNING</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="OFFLINE">OFFLINE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">Motor Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Robotic Arm Shoulder J2"
                  className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Motor Type *</label>
                  <input
                    required
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Location *</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Assembly Cell B1"
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="border-t border-[#222834] pt-3">
                <div className="mb-2 text-xs font-semibold text-slate-300">
                  Sensor Thresholds
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] text-slate-400">Vib Max (mm/s)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={form.vibrationMax}
                      onChange={(e) => setForm({ ...form, vibrationMax: Number(e.target.value) })}
                      className="w-full rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">Temp Max (°C)</label>
                    <input
                      type="number"
                      step="1"
                      value={form.temperatureMax}
                      onChange={(e) => setForm({ ...form, temperatureMax: Number(e.target.value) })}
                      className="w-full rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">Current Max (A)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={form.currentMax}
                      onChange={(e) => setForm({ ...form, currentMax: Number(e.target.value) })}
                      className="w-full rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">Speed Min (RPM)</label>
                    <input
                      type="number"
                      step="50"
                      value={form.speedMin}
                      onChange={(e) => setForm({ ...form, speedMin: Number(e.target.value) })}
                      className="w-full rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">Speed Max (RPM)</label>
                    <input
                      type="number"
                      step="50"
                      value={form.speedMax}
                      onChange={(e) => setForm({ ...form, speedMax: Number(e.target.value) })}
                      className="w-full rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#222834] bg-[#1A1F29] px-4 py-2 text-xs font-medium text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Motor' : 'Create Motor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Asset Details Modal */}
      {viewMotor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#222834] bg-[#141820] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-[#FF6B1A]">{viewMotor.motorId}</span>
                <h2 className="text-lg font-bold text-white">{viewMotor.name}</h2>
                <p className="text-xs text-slate-400">
                  {viewMotor.type} · {viewMotor.location}
                </p>
              </div>
              <button
                onClick={() => setViewMotor(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2 border-t border-[#222834] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Status</span>
                <StatusBadge status={viewMotor.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Health Score</span>
                <span className="font-mono font-semibold text-white">
                  {viewMotor.latestReading && viewMotor.healthScore != null
                    ? `${viewMotor.healthScore}%`
                    : 'No sensor data available'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Installed</span>
                <span className="font-mono text-slate-300">
                  {new Date(viewMotor.installationDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vib / Temp Limits</span>
                <span className="font-mono text-slate-300">
                  {viewMotor.thresholds?.vibrationMax ?? 4.5} mm/s ·{' '}
                  {viewMotor.thresholds?.temperatureMax ?? 75}°C
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Speed / Current Limits</span>
                <span className="font-mono text-slate-300">
                  {viewMotor.thresholds?.speedMin ?? 900}–{viewMotor.thresholds?.speedMax ?? 1850} RPM ·{' '}
                  {viewMotor.thresholds?.currentMax ?? 20} A
                </span>
              </div>
              {viewMotor.description && (
                <p className="pt-2 text-slate-300">{viewMotor.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Remove ${deleteTarget?.motorId}?`}
        description={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.motorId}) from the fleet registry?`}
        confirmLabel="Remove Motor"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
