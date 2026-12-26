import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search, Shield, UserX, UserCheck,
  Trash2, AlertTriangle, RefreshCw, Eye, Ticket, IdCard, Settings, Users
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import Button from '../../components/ui/Button';
import useAuth from '../../hooks/useAuth';

export default function AdminUsersTab() {
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();
  const isSuperAdmin = currentAdmin?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Credits, Unlock Fee & CNIC settings state
  const [creditSettings, setCreditSettings] = useState(null);
  const [policyMode, setPolicyMode] = useState('female_only');
  const [policyAmount, setPolicyAmount] = useState(1);
  const [unlockFeeInput, setUnlockFeeInput] = useState(1000);
  const [unlockOriginalFeeInput, setUnlockOriginalFeeInput] = useState(2500);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Multi-select checkboxes for bulk credit assignment
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [bulkSelectedAmount, setBulkSelectedAmount] = useState(1);
  const [bulkSelectedNotes, setBulkSelectedNotes] = useState('');

  // Single-user Credit Adjust modal
  const [creditModalUser, setCreditModalUser] = useState(null);
  const [creditDelta, setCreditDelta] = useState(1);
  const [creditNotes, setCreditNotes] = useState('');
  const [creditSaving, setCreditSaving] = useState(false);
  const [creditModalError, setCreditModalError] = useState('');

  // Single-user CNIC / NICOP / Passport entry modal
  const [cnicModalUser, setCnicModalUser] = useState(null);
  const [cnicNumberInput, setCnicNumberInput] = useState('');
  const [cnicIdType, setCnicIdType] = useState('cnic'); // 'cnic' | 'passport'
  const [cnicAllowRelink, setCnicAllowRelink] = useState(false);
  const [cnicAllowGuardianMulti, setCnicAllowGuardianMulti] = useState(false);
  const [cnicGrantBonus, setCnicGrantBonus] = useState(true);
  const [cnicNotesInput, setCnicNotesInput] = useState('');
  const [cnicSaving, setCnicSaving] = useState(false);
  const [cnicModalError, setCnicModalError] = useState('');

  // CNIC Registry modal
  const [cnicRegistryOpen, setCnicRegistryOpen] = useState(false);
  const [cnicRecords, setCnicRecords] = useState([]);
  const [cnicRecordsLoading, setCnicRecordsLoading] = useState(false);
  const [cnicSearch, setCnicSearch] = useState('');
  const [cnicStatusFilter, setCnicStatusFilter] = useState('');
  const [cnicRecordsPage, setCnicRecordsPage] = useState({ current_page: 1, last_page: 1, total: 0 });

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers({
        page,
        search: search || undefined,
        status: statusFilter || undefined,
        role: roleFilter || undefined,
      });
      setUsers(data.data || []);
      setPagination({
        current_page: data.current_page,
        last_page: data.last_page,
        total: data.total,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCreditSettings = async () => {
    try {
      const data = await adminApi.getCreditSettings();
      setCreditSettings(data);
      setPolicyMode(data.free_cnic_credit_mode || 'female_only');
      setPolicyAmount(data.free_cnic_credit_amount ?? 1);
      if (data.contact_unlock_fee !== undefined) {
        setUnlockFeeInput(data.contact_unlock_fee);
      }
      if (data.contact_unlock_original_fee !== undefined) {
        setUnlockOriginalFeeInput(data.contact_unlock_original_fee);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCnicRecords = async (page = 1) => {
    setCnicRecordsLoading(true);
    try {
      const data = await adminApi.getCnicRecords({
        page,
        search: cnicSearch || undefined,
        status: cnicStatusFilter || undefined,
      });
      setCnicRecords(data.data || []);
      setCnicRecordsPage({
        current_page: data.current_page,
        last_page: data.last_page,
        total: data.total,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setCnicRecordsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [statusFilter, roleFilter]);

  useEffect(() => {
    fetchCreditSettings();
  }, []);

  useEffect(() => {
    if (cnicRegistryOpen) {
      fetchCnicRecords(1);
    }
  }, [cnicRegistryOpen, cnicStatusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers(1);
  };

  const handleToggleSuspend = async (user) => {
    setActionLoadingId(user.id);
    setMessage(null);
    try {
      if (user.status === 'suspended') {
        const res = await adminApi.activateUser(user.id);
        setMessage({ type: 'success', text: res.message });
      } else {
        const res = await adminApi.suspendUser(user.id);
        setMessage({ type: 'success', text: res.message });
      }
      fetchUsers(pagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Action failed.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleChangeRole = async (user, newRole) => {
    if (!newRole || newRole === user.role) return;
    setActionLoadingId(user.id);
    setMessage(null);
    try {
      const res = await adminApi.updateUserRole(user.id, newRole);
      setMessage({ type: 'success', text: res.message });
      fetchUsers(pagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Role update failed.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDeleteUser) return;
    setActionLoadingId(confirmDeleteUser.id);
    setMessage(null);
    try {
      const res = await adminApi.deleteUser(confirmDeleteUser.id);
      setMessage({ type: 'success', text: res.message });
      setConfirmDeleteUser(null);
      fetchUsers(pagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleViewDetail = async (id) => {
    setDetailLoading(true);
    try {
      const data = await adminApi.getUser(id);
      setSelectedUserDetail(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSavePolicy = async () => {
    setSavingPolicy(true);
    setMessage(null);
    try {
      const res = await adminApi.updateCreditSettings({
        free_cnic_credit_mode: policyMode,
        free_cnic_credit_amount: Number(policyAmount),
        contact_unlock_fee: Number(unlockFeeInput),
        contact_unlock_original_fee: Number(unlockOriginalFeeInput),
      });
      setMessage({ type: 'success', text: res.message || 'Pricing & credit policy updated.' });
      queryClient.invalidateQueries({ queryKey: ['public_pricing'] });
      fetchCreditSettings();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update pricing & credit policy.' });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleBulkGrant = async (mode) => {
    const label =
      mode === 'cnic_zero_female'
        ? 'eligible FEMALE users with saved CNIC and 0 credits'
        : mode === 'cnic_zero_all'
        ? 'ALL eligible users with saved CNIC and 0 credits'
        : `${selectedUserIds.length} selected user(s)`;

    if (!window.confirm(`Assign credits to ${label}?`)) return;

    setBulkLoading(true);
    setMessage(null);
    try {
      const payload =
        mode === 'selected'
          ? {
              mode: 'selected',
              amount: Number(bulkSelectedAmount) || 1,
              user_ids: selectedUserIds,
              notes: bulkSelectedNotes.trim() || undefined,
            }
          : {
              mode,
              amount: Number(policyAmount) || 1,
            };
      const res = await adminApi.bulkGrantCredits(payload);
      setMessage({ type: 'success', text: res.message });
      if (mode === 'selected') {
        setSelectedUserIds([]);
        setBulkSelectedNotes('');
      }
      fetchUsers(pagination.current_page);
      fetchCreditSettings();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Bulk grant failed.' });
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSaveSingleCredit = async (e) => {
    e.preventDefault();
    if (!creditModalUser) return;
    setCreditSaving(true);
    setCreditModalError('');
    try {
      const res = await adminApi.adjustUserCredits(creditModalUser.id, {
        delta: Number(creditDelta),
        notes: creditNotes.trim() || undefined,
      });
      setMessage({ type: 'success', text: res.message });
      setCreditModalUser(null);
      fetchUsers(pagination.current_page);
      fetchCreditSettings();
    } catch (err) {
      setCreditModalError(err.response?.data?.message || 'Failed to adjust credits.');
    } finally {
      setCreditSaving(false);
    }
  };

  const handleSaveUserCnic = async (e) => {
    e.preventDefault();
    if (!cnicModalUser) return;
    setCnicSaving(true);
    setCnicModalError('');
    try {
      const res = await adminApi.saveUserCnic(cnicModalUser.id, {
        cnic_number: cnicNumberInput.trim(),
        id_type: cnicIdType,
        allow_relink_deleted: cnicAllowRelink,
        allow_guardian_multi_link: cnicAllowGuardianMulti,
        holder_type: cnicAllowGuardianMulti ? 'guardian' : 'candidate',
        grant_eligible_bonus: cnicGrantBonus,
        notes: cnicNotesInput.trim() || undefined,
      });
      setMessage({ type: 'success', text: res.message });
      setCnicModalUser(null);
      setCnicIdType('cnic');
      setCnicAllowGuardianMulti(false);
      fetchUsers(pagination.current_page);
      fetchCreditSettings();
    } catch (err) {
      setCnicModalError(err.response?.data?.message || 'Failed to save CNIC.');
    } finally {
      setCnicSaving(false);
    }
  };

  const toggleSelectUser = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const toggleSelectAllOnPage = () => {
    const pageCustomerIds = users.filter((u) => u.role === 'user').map((u) => u.id);
    const allSelected = pageCustomerIds.length > 0 && pageCustomerIds.every((id) => selectedUserIds.includes(id));
    if (allSelected) {
      setSelectedUserIds((prev) => prev.filter((id) => !pageCustomerIds.includes(id)));
    } else {
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...pageCustomerIds])));
    }
  };

  return (
    <div className="space-y-6">
      {/* Credits Policy, Bulk Grant & CNIC Registry Panel */}
      <div className="p-5 rounded-2xl border border-white/10 bg-navy-800/70 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-amber-400" />
              <span>CNIC Verification Free Credit Policy &amp; Registry</span>
            </h3>
            <p className="text-xs text-slate-400">
              Control automatic free credits when CNIC is verified, prevent duplicate CNICs (even after account deletion), or assign credits manually.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={policyMode}
              onChange={(e) => setPolicyMode(e.target.value)}
              className="px-3 py-1.5 bg-navy-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-magenta-500"
            >
              <option value="female_only">Free Credit: Female Verified Only</option>
              <option value="all">Free Credit: All Verified Users</option>
              <option value="off">Free Credit: Off (Discontinued)</option>
            </select>
            <input
              type="number"
              min="0"
              max="10"
              value={policyAmount}
              onChange={(e) => setPolicyAmount(e.target.value)}
              title="Free credit amount per verification"
              className="w-16 px-2.5 py-1.5 bg-navy-900 border border-slate-700 rounded-xl text-xs text-white font-mono text-center focus:outline-none"
            />
            <Button size="sm" variant="primary" onClick={handleSavePolicy} isLoading={savingPolicy}>
              Save Settings
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={IdCard}
              onClick={() => setCnicRegistryOpen(true)}
            >
              CNIC Registry ({creditSettings?.stats?.total_cnic_records ?? 0})
            </Button>
          </div>
        </div>

        {/* Dynamic Contact Unlock Fee Controls (applies live across Website, Backend & Mobile App) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-300 font-semibold">Contact Unlock Fee (PKR):</span>
              <input
                type="number"
                min="100"
                max="50000"
                step="50"
                value={unlockFeeInput}
                onChange={(e) => setUnlockFeeInput(e.target.value)}
                className="w-24 px-2.5 py-1.5 bg-navy-900 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-mono font-bold text-center focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Original / Cut Price (0 = off):</span>
              <input
                type="number"
                min="0"
                max="50000"
                step="50"
                value={unlockOriginalFeeInput}
                onChange={(e) => setUnlockOriginalFeeInput(e.target.value)}
                className="w-24 px-2.5 py-1.5 bg-navy-900 border border-slate-700 rounded-xl text-xs text-slate-300 font-mono text-center focus:outline-none focus:border-magenta-500"
              />
            </div>
          </div>
          <div className="text-xs text-slate-300 bg-navy-900/80 border border-white/10 px-3 py-1.5 rounded-xl">
            Live Display:{' '}
            {Number(unlockOriginalFeeInput) > Number(unlockFeeInput) && (
              <span className="line-through text-slate-500 mr-1.5">
                Rs. {Number(unlockOriginalFeeInput).toLocaleString('en-US')}
              </span>
            )}
            <strong className="text-emerald-400">
              Rs. {Number(unlockFeeInput || 0).toLocaleString('en-US')} PKR
            </strong>
          </div>
        </div>

        {creditSettings?.stats && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-navy-900/80 border border-white/10 text-slate-300">
                Eligible Female (CNIC, 0 Credits): <strong className="text-emerald-400">{creditSettings.stats.eligible_female_cnic_zero_credits}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-navy-900/80 border border-white/10 text-slate-300">
                Eligible All (CNIC, 0 Credits): <strong className="text-cyan-400">{creditSettings.stats.eligible_all_cnic_zero_credits}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-navy-900/80 border border-white/10 text-slate-300">
                Deleted Account CNICs Kept: <strong className="text-amber-300">{creditSettings.stats.deleted_cnic_records}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-navy-900/80 border border-white/10 text-slate-300">
                Active Credits Total: <strong className="text-white">{creditSettings.stats.total_active_credits}</strong>
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={Ticket}
                isLoading={bulkLoading}
                disabled={creditSettings.stats.eligible_female_cnic_zero_credits === 0}
                onClick={() => handleBulkGrant('cnic_zero_female')}
              >
                Grant Eligible Female CNICs
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Users}
                isLoading={bulkLoading}
                disabled={creditSettings.stats.eligible_all_cnic_zero_credits === 0}
                onClick={() => handleBulkGrant('cnic_zero_all')}
              >
                Grant All Eligible CNICs
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Multi-user Selected Bulk Credit Bar */}
      {selectedUserIds.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-bold text-amber-200">
            {selectedUserIds.length} user(s) selected for credit assignment
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="1"
              max="100"
              value={bulkSelectedAmount}
              onChange={(e) => setBulkSelectedAmount(e.target.value)}
              className="w-16 px-2 py-1.5 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white text-center"
              title="Credits to add"
            />
            <input
              type="text"
              value={bulkSelectedNotes}
              onChange={(e) => setBulkSelectedNotes(e.target.value)}
              placeholder="Optional note (e.g. Advance bundle)"
              className="px-2.5 py-1.5 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500"
            />
            <Button size="sm" variant="primary" isLoading={bulkLoading} onClick={() => handleBulkGrant('selected')}>
              Assign Credits
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedUserIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Search & Filter Header */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-magenta-500"
            />
          </div>
          <Button type="submit" size="sm" variant="primary">Search</Button>
        </form>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-magenta-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-magenta-500"
          >
            <option value="">All Roles</option>
            <option value="user">Standard Users</option>
            <option value="staff">Staff Members</option>
            <option value="admin">Administrators</option>
          </select>

          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => fetchUsers(pagination.current_page)} isLoading={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Notification Toast */}
      {message && (
        <div className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between ${
          message.type === 'success' 
            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
            : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
        }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-xs underline hover:opacity-80">Dismiss</button>
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-navy-800/60 shadow-sm">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-navy-900/80 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-white/10">
            <tr>
              <th className="px-3 py-3.5 w-8">
                <input
                  type="checkbox"
                  onChange={toggleSelectAllOnPage}
                  checked={
                    users.filter((u) => u.role === 'user').length > 0 &&
                    users.filter((u) => u.role === 'user').every((u) => selectedUserIds.includes(u.id))
                  }
                  aria-label="Select all customer users on page"
                  className="rounded border-slate-600 bg-navy-900 text-magenta-500"
                />
              </th>
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Role</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Profile &amp; CNIC</th>
              <th className="px-5 py-3.5">Credits</th>
              <th className="px-5 py-3.5">Joined</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users.length > 0 ? (
              users.map((u) => {
                const isWorking = actionLoadingId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-3 py-3.5">
                      {u.role === 'user' && (
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(u.id)}
                          onChange={() => toggleSelectUser(u.id)}
                          aria-label={`Select ${u.name}`}
                          className="rounded border-slate-600 bg-navy-900 text-magenta-500"
                        />
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{u.email}</div>
                      {u.phone && (
                        <div className="text-xs text-emerald-400 font-mono mt-0.5 flex items-center gap-1" title="User Phone">
                          <span>📞 {u.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {isSuperAdmin ? (
                        <select
                          value={u.role}
                          disabled={isWorking}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                          aria-label={`Change role for ${u.name}`}
                          className={`text-xs font-bold rounded-lg px-2.5 py-1 border transition cursor-pointer outline-none ${
                            u.role === 'admin'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : u.role === 'staff'
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              : 'bg-slate-700/50 text-slate-300 border-slate-600/50'
                          }`}
                        >
                          <option value="user" className="bg-navy-900 text-slate-300">User</option>
                          <option value="staff" className="bg-navy-900 text-cyan-300">Staff</option>
                          <option value="admin" className="bg-navy-900 text-amber-300">Admin</option>
                        </select>
                      ) : (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                          u.role === 'admin' 
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                            : u.role === 'staff'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'bg-slate-700/50 text-slate-300'
                        }`}>
                          {u.role === 'admin' && <Shield className="w-3 h-3 text-amber-400" />}
                          {u.role === 'staff' && <Shield className="w-3 h-3 text-cyan-400" />}
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                        u.status === 'active' 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        {u.status === 'active' ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 space-y-1">
                      {u.profile ? (
                        <span className="text-xs font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20 inline-block">
                          {u.profile.profile_code} ({u.profile.gender})
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 italic block">No Profile</span>
                      )}
                      {u.cnic_record ? (
                        <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 block w-fit">
                          CNIC: {u.cnic_record.cnic_masked}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500 block">No CNIC saved</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                        (u.unlock_credits ?? 0) > 0
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        <Ticket className="w-3 h-3" />
                        {u.unlock_credits ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Assign / Adjust Credits */}
                        <button
                          onClick={() => {
                            setCreditModalUser(u);
                            setCreditDelta(1);
                            setCreditNotes('');
                            setCreditModalError('');
                          }}
                          title="Assign or Adjust Credits"
                          className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/20 transition"
                        >
                          <Ticket className="w-4 h-4" />
                        </button>

                        {/* Save / Link CNIC */}
                        <button
                          onClick={() => {
                            setCnicModalUser(u);
                            setCnicNumberInput('');
                            setCnicAllowRelink(false);
                            setCnicGrantBonus(true);
                            setCnicNotesInput('');
                            setCnicModalError('');
                          }}
                          title="Save / Link CNIC Number"
                          className="p-1.5 rounded-lg text-cyan-400 hover:bg-cyan-500/20 transition"
                        >
                          <IdCard className="w-4 h-4" />
                        </button>

                        {/* View User Detail */}
                        <button
                          onClick={() => handleViewDetail(u.id)}
                          title="View Details"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-700 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Suspend / Activate Toggle */}
                        <button
                          onClick={() => handleToggleSuspend(u)}
                          disabled={isWorking}
                          title={u.status === 'suspended' ? 'Activate User' : 'Suspend User'}
                          className={`p-1.5 rounded-lg transition ${
                            u.status === 'suspended' 
                              ? 'text-emerald-400 hover:bg-emerald-500/20' 
                              : 'text-amber-400 hover:bg-amber-500/20'
                          }`}
                        >
                          {u.status === 'suspended' ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                        </button>

                        {/* Delete User Modal trigger (Super Admin only) */}
                        {isSuperAdmin && (
                          <button
                            onClick={() => setConfirmDeleteUser(u)}
                            disabled={isWorking}
                            title="Permanently Delete Account"
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="px-5 py-8 text-center text-slate-500 text-sm">
                  {loading ? 'Loading users...' : 'No users match the search criteria.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Showing page {pagination.current_page} of {pagination.last_page} ({pagination.total} total)</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.current_page <= 1}
              onClick={() => fetchUsers(pagination.current_page - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => fetchUsers(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteUser && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 pt-20 sm:pt-24 pb-8 overflow-y-auto">
          <div className="bg-navy-900 border border-rose-500/30 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Delete User Account</h3>
            </div>
            <p className="text-sm text-slate-300">
              Are you sure you want to permanently delete <strong className="text-white">[{confirmDeleteUser.name}]</strong> ({confirmDeleteUser.email})?
            </p>
            <p className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
              This will permanently delete their profile, sent/received requests, and shortlists. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteUser(null)}>
                Cancel
              </Button>
              <Button size="sm" variant="danger" onClick={handleDeleteUser} isLoading={actionLoadingId === confirmDeleteUser.id}>
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 pt-20 sm:pt-24 pb-8 overflow-y-auto">
          <div className="bg-navy-900 border border-white/15 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedUserDetail.name}</h3>
                <p className="text-xs text-slate-400 font-mono">{selectedUserDetail.email}</p>
              </div>
              <button 
                onClick={() => setSelectedUserDetail(null)}
                className="text-slate-400 hover:text-white text-sm px-2.5 py-1 rounded-lg bg-navy-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-navy-800/80 rounded-xl border border-white/5">
                <span className="text-slate-400 block mb-1">Status & Role</span>
                <span className="font-semibold text-white capitalize">{selectedUserDetail.status} • {selectedUserDetail.role}</span>
              </div>
              <div className="p-3 bg-navy-800/80 rounded-xl border border-white/5">
                <span className="text-slate-400 block mb-1">Email Verified</span>
                <span className="font-semibold text-white">
                  {selectedUserDetail.email_verified_at ? 'Yes (Verified)' : 'No (Unverified)'}
                </span>
              </div>
              <div className="p-3 bg-navy-800/80 rounded-xl border border-white/5 col-span-2 sm:col-span-1">
                <span className="text-slate-400 block mb-1">Phone / WhatsApp</span>
                {selectedUserDetail.phone ? (
                  <a 
                    href={`https://wa.me/${selectedUserDetail.phone.replace(/[^0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-emerald-400 font-mono font-semibold hover:underline flex items-center gap-1.5"
                    title="Open chat on WhatsApp"
                  >
                    💬 {selectedUserDetail.phone}
                  </a>
                ) : (
                  <span className="text-slate-500 italic">Not provided</span>
                )}
              </div>
            </div>

            {selectedUserDetail.profile ? (
              <div className="p-4 bg-navy-800/60 rounded-xl border border-white/5 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400">Associated Candidate Profile</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                  <div>Code: <strong className="text-white font-mono">{selectedUserDetail.profile.profile_code}</strong></div>
                  <div>Gender: <strong className="text-white capitalize">{selectedUserDetail.profile.gender}</strong></div>
                  <div>City: <strong className="text-white capitalize">{selectedUserDetail.profile.city || 'N/A'}</strong></div>
                  <div>Profession: <strong className="text-white">{selectedUserDetail.profile.profession || 'N/A'}</strong></div>
                  <div>Status: <strong className="text-emerald-400 capitalize">{selectedUserDetail.profile.profile_status}</strong></div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic p-3 bg-navy-800/40 rounded-xl">No candidate profile created yet.</div>
            )}

            <div className="text-xs space-y-2">
              <h4 className="font-bold uppercase tracking-wider text-slate-400">Activity, CNIC &amp; Credits Summary</h4>
              <div className="flex flex-wrap gap-4">
                <span className="text-slate-300">Unlock Credits: <strong className="text-amber-300">{selectedUserDetail.unlock_credits ?? 0}</strong></span>
                <span className="text-slate-300">CNIC: <strong className="text-emerald-300 font-mono">{selectedUserDetail.cnic_record?.cnic_formatted || selectedUserDetail.cnic_record?.cnic_masked || 'Not Saved'}</strong></span>
                <span className="text-slate-300">Sent Requests: <strong className="text-white">{selectedUserDetail.sent_requests?.length || 0}</strong></span>
                <span className="text-slate-300">Received Requests: <strong className="text-white">{selectedUserDetail.received_requests?.length || 0}</strong></span>
                <span className="text-slate-300">Payments: <strong className="text-white">{selectedUserDetail.payments?.length || 0}</strong></span>
              </div>
              {selectedUserDetail.credit_transactions?.length > 0 && (
                <div className="pt-2 space-y-1 max-h-36 overflow-y-auto">
                  {selectedUserDetail.credit_transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-navy-800/70 border border-white/5 text-[11px]">
                      <span className="text-slate-300">
                        <strong className={tx.delta > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                        </strong>{' '}
                        ({tx.reason}) {tx.notes ? `— ${tx.notes}` : ''}
                      </span>
                      <span className="text-slate-500 font-mono">Bal: {tx.balance_after}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Adjust Single User Credits Modal */}
      {creditModalUser && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-amber-500/30 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Ticket className="w-4 h-4 text-amber-400" />
                <span>Adjust Credits — {creditModalUser.name}</span>
              </h3>
              <button onClick={() => setCreditModalUser(null)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            <p className="text-xs text-slate-300">
              Current Balance: <strong className="text-amber-300">{creditModalUser.unlock_credits ?? 0}</strong> credit(s). Use positive numbers to add (e.g. <code>3</code> for advance payment) or negative to deduct (e.g. <code>-1</code>).
            </p>
            {creditModalError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {creditModalError}
              </div>
            )}
            <form onSubmit={handleSaveSingleCredit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Credit Adjustment (Delta) *</label>
                <input
                  type="number"
                  min="-50"
                  max="100"
                  value={creditDelta}
                  onChange={(e) => setCreditDelta(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notes (e.g., Advance payment Rs. {Number(unlockFeeInput || 1000).toLocaleString('en-US')})</label>
                <input
                  type="text"
                  value={creditNotes}
                  onChange={(e) => setCreditNotes(e.target.value)}
                  placeholder="Optional audit note"
                  className="w-full px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setCreditModalUser(null)}>Cancel</Button>
                <Button type="submit" size="sm" variant="primary" isLoading={creditSaving}>Save Credits</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save / Link CNIC Modal */}
      {cnicModalUser && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-cyan-500/30 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <IdCard className="w-4 h-4 text-cyan-400" />
                <span>Save CNIC / NICOP / Passport — {cnicModalUser.name}</span>
              </h3>
              <button onClick={() => setCnicModalUser(null)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            {cnicModalUser.cnic_record && (
              <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg font-mono">
                Current ID on file: {cnicModalUser.cnic_record.cnic_masked}
              </p>
            )}
            {cnicModalError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {cnicModalError}
              </div>
            )}
            <form onSubmit={handleSaveUserCnic} className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    {cnicIdType === 'passport' ? 'Passport Number *' : '13-Digit CNIC / NICOP *'}
                  </label>
                  <div className="inline-flex rounded-lg bg-navy-950 p-0.5 border border-slate-700">
                    <button
                      type="button"
                      onClick={() => setCnicIdType('cnic')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                        cnicIdType === 'cnic' ? 'bg-magenta-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      CNIC / NICOP
                    </button>
                    <button
                      type="button"
                      onClick={() => setCnicIdType('passport')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                        cnicIdType === 'passport' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Passport
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={cnicNumberInput}
                  onChange={(e) => setCnicNumberInput(e.target.value)}
                  placeholder={cnicIdType === 'passport' ? 'AB1234567 or 543210987' : '35202-1234567-1'}
                  required
                  className="w-full px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cnicGrantBonus}
                  onChange={(e) => setCnicGrantBonus(e.target.checked)}
                  className="rounded border-slate-600 bg-navy-800 text-magenta-500"
                />
                <span>Grant free credit if eligible under current Admin Policy</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cnicAllowRelink}
                  onChange={(e) => setCnicAllowRelink(e.target.checked)}
                  className="rounded border-slate-600 bg-navy-800 text-magenta-500"
                />
                <span>Allow re-linking if CNIC belonged to a deleted account (0 free credits)</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-500/25 rounded-lg p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cnicAllowGuardianMulti}
                  onChange={(e) => setCnicAllowGuardianMulti(e.target.checked)}
                  className="rounded border-cyan-500/50 bg-navy-800 text-cyan-400 mt-0.5"
                />
                <span>Allow linking as additional Guardian CNIC (sibling/family profile — max 1 free credit per CNIC)</span>
              </label>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notes</label>
                <input
                  type="text"
                  value={cnicNotesInput}
                  onChange={(e) => setCnicNotesInput(e.target.value)}
                  placeholder="e.g. Backfilled from verified CNIC photo"
                  className="w-full px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setCnicModalUser(null)}>Cancel</Button>
                <Button type="submit" size="sm" variant="primary" isLoading={cnicSaving}>Save CNIC</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CNIC Registry Modal */}
      {cnicRegistryOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 pt-16 overflow-y-auto">
          <div className="bg-navy-900 border border-white/15 rounded-2xl max-w-4xl w-full p-6 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <IdCard className="w-5 h-5 text-cyan-400" />
                  <span>CNIC Registry (Active &amp; Deleted Accounts)</span>
                </h3>
                <p className="text-xs text-slate-400">Records remain preserved even if a user deletes their account to block duplicate profiles &amp; repeat bonuses.</p>
              </div>
              <button onClick={() => setCnicRegistryOpen(false)} className="text-slate-400 hover:text-white text-sm px-2.5 py-1 rounded-lg bg-navy-800">✕ Close</button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchCnicRecords(1);
                }}
                className="flex-1 flex gap-2"
              >
                <input
                  type="text"
                  value={cnicSearch}
                  onChange={(e) => setCnicSearch(e.target.value)}
                  placeholder="Search exact 13-digit CNIC/NICOP, Passport No., masked ID, name, or profile code..."
                  className="flex-1 px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500"
                />
                <Button type="submit" size="sm" variant="primary">Search</Button>
              </form>
              <select
                value={cnicStatusFilter}
                onChange={(e) => setCnicStatusFilter(e.target.value)}
                className="px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-xs text-white"
              >
                <option value="">All Records</option>
                <option value="active">Active Accounts</option>
                <option value="deleted">Deleted Accounts</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-navy-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">CNIC</th>
                    <th className="px-4 py-2.5">Account</th>
                    <th className="px-4 py-2.5">Free Credit</th>
                    <th className="px-4 py-2.5">Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {cnicRecords.length > 0 ? (
                    cnicRecords.map((rec) => {
                      const linkedList = Array.isArray(rec.linked_users) && rec.linked_users.length > 0
                        ? rec.linked_users
                        : (rec.user ? [{
                            id: rec.user.id,
                            name: rec.user.name,
                            email: rec.user.email,
                            profile_code: rec.user.profile?.profile_code,
                            holder_type: rec.holder_type || 'candidate',
                            guardian_relation: rec.guardian_relation,
                          }] : []);

                      return (
                        <tr key={rec.id}>
                          <td className="px-4 py-2.5 font-mono text-white align-top">
                            <div>{rec.cnic_formatted || rec.cnic_masked}</div>
                            {linkedList.length > 1 && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-sans font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                                Guardian Multi-Profile ({linkedList.length})
                              </div>
                            )}
                            {rec.notes && <div className="text-[10px] text-slate-400 font-sans mt-0.5">{rec.notes}</div>}
                          </td>
                          <td className="px-4 py-2.5 align-top">
                            {linkedList.length > 0 ? (
                              <div className="space-y-1.5">
                                {linkedList.map((lu) => (
                                  <div key={lu.id} className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-white font-semibold">{lu.name}</span>
                                    <span className="text-slate-400">({lu.email})</span>
                                    {lu.profile_code && (
                                      <span className="text-purple-300 font-mono">{lu.profile_code}</span>
                                    )}
                                    {lu.holder_type === 'guardian' ? (
                                      <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 rounded capitalize">
                                        Guardian{lu.guardian_relation ? `: ${lu.guardian_relation}` : ''}
                                      </span>
                                    ) : linkedList.length > 1 ? (
                                      <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                                        Self
                                      </span>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-amber-300 font-semibold">
                                Deleted Account {rec.last_user_deleted_at ? `(${new Date(rec.last_user_deleted_at).toLocaleDateString()})` : ''}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 align-top">
                            {rec.free_credit_granted_at ? (
                              <span className="text-emerald-400 font-semibold">Claimed</span>
                            ) : (
                              <span className="text-slate-500">Not Claimed</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-slate-400 align-top">
                            {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : '-'}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-4 py-6 text-center text-slate-500">
                        {cnicRecordsLoading ? 'Loading CNIC records...' : 'No CNIC records found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {cnicRecordsPage.last_page > 1 && (
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Page {cnicRecordsPage.current_page} of {cnicRecordsPage.last_page} ({cnicRecordsPage.total} total)</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={cnicRecordsPage.current_page <= 1} onClick={() => fetchCnicRecords(cnicRecordsPage.current_page - 1)}>Previous</Button>
                  <Button size="sm" variant="secondary" disabled={cnicRecordsPage.current_page >= cnicRecordsPage.last_page} onClick={() => fetchCnicRecords(cnicRecordsPage.current_page + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
