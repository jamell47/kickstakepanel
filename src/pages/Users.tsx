import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFetch, usePost } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatKES, formatDate, timeAgo } from '@/lib/format';

interface UserRow {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  country: string | null;
  balance: number;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  role: 'USER' | 'ADMIN';
  adminRole: string | null;
  kycStatus: string;
  accountStatus: string;
  isVerified: boolean;
  isOnline: boolean;
  riskStatus: string;
  riskScore: number;
  followers: number;
  following: number;
  lastLoginAt: string | null;
  createdAt: string;
  matchesPlayed: number;
  winRate: number;
}

interface ListResponse {
  items: UserRow[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

const ACCOUNT_TONES: Record<string, 'green' | 'red' | 'orange' | 'gold' | 'slate'> = {
  ACTIVE: 'green',
  SUSPENDED: 'orange',
  BANNED: 'red',
  PENDING_KYC: 'gold',
};

export default function UsersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [role, setRole] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [kycStatus, setKycStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<UserRow | null>(null);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: string; user: UserRow } | null>(null);
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState('');

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'users', String(page), String(pageSize), debounced, role, accountStatus, kycStatus],
    `/admin/users?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(debounced)}&role=${role}&accountStatus=${accountStatus}&kycStatus=${kycStatus}`
  );

  const runAction = async (url: string, body?: Record<string, unknown>) => {
    const res = await api.post(url, body ?? {});
    return res.data?.data;
  };

  const handleAction = async (type: string, user: UserRow) => {
    try {
      if (type === 'delete') {
        await api.delete(`/admin/users/${user.id}`);
        toast.success(`Deleted ${user.username}`);
      } else if (type === 'reset') {
        await runAction(`/admin/users/${user.id}/reset-password`, { newPassword });
        toast.success(`Password reset for ${user.username}`);
      } else {
        await runAction(`/admin/users/${user.id}/${type}`);
        toast.success(`${type[0].toUpperCase() + type.slice(1)}d ${user.username}`);
      }
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirmAction(null);
      setResetTarget(null);
    }
  };

  const handleEdit = async () => {
    if (!editing) return;
    try {
      const res = await api.patch(`/admin/users/${editing.id}`, {
        username: editing.username,
        email: editing.email,
        phone: editing.phone,
        country: editing.country,
        role: editing.role,
        adminRole: editing.adminRole || undefined,
        kycStatus: editing.kycStatus,
        accountStatus: editing.accountStatus,
        isVerified: editing.isVerified,
      });
      if (res.data?.data) {
        qc.invalidateQueries({ queryKey: ['admin', 'users'] });
        qc.setQueryData(['admin', 'users', 'detail', editing.id], res.data.data);
        toast.success('User updated');
        setEditing(null);
      }
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Update failed');
    }
  };

  const handleBulk = async () => {
    if (!bulkIds.length || !bulkStatus) return;
    try {
      await Promise.all(
        bulkIds.map((id) => runAction(`/admin/users/${id}/${bulkStatus}`))
      );
      toast.success(`Applied ${bulkStatus} to ${bulkIds.length} users`);
      setBulkIds([]);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Bulk action failed');
    }
  };

  const rows = useMemo(() => data?.items ?? [], [data]);

  const visibleFields = rows.filter((r) => {
    const s = debounced.toLowerCase();
    if (!s) return true;
    return (
      r.username?.toLowerCase().includes(s) ||
      r.email?.toLowerCase().includes(s) ||
      r.phone?.toLowerCase().includes(s)
    );
  });

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={`${data?.total ?? 0} registered users`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search users…"
              className="input !w-56"
            />
            <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="input !w-36">
              <option value="">All Roles</option>
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <select value={accountStatus} onChange={(e) => { setAccountStatus(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="BANNED">Banned</option>
              <option value="PENDING_KYC">Pending KYC</option>
            </select>
            <select value={kycStatus} onChange={(e) => { setKycStatus(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All KYC</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="PENDING">Pending</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        }
      />

      {bulkIds.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-royal-500/30 bg-royal-500/10 px-4 py-3">
          <p className="text-sm text-royal-300">{bulkIds.length} selected</p>
          <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="input !w-44 !py-1.5">
            <option value="">Bulk action…</option>
            <option value="suspend">Suspend</option>
            <option value="activate">Activate</option>
            <option value="ban">Ban</option>
            <option value="verify">Verify</option>
          </select>
          <button onClick={handleBulk} className="btn-primary !py-1.5" disabled={!bulkStatus}>
            Apply
          </button>
          <button onClick={() => setBulkIds([])} className="btn-secondary !py-1.5">
            Clear
          </button>
        </div>
      )}

      {isLoading ? (
        <Loader label="Loading users…" />
      ) : !visibleFields.length ? (
        <EmptyState icon="👥" title="No users found" message="Try adjusting your search or filters." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">
                    <input
                      type="checkbox"
                      checked={bulkIds.length === visibleFields.length && visibleFields.length > 0}
                      onChange={(e) => setBulkIds(e.target.checked ? visibleFields.map((u) => u.id) : [])}
                      className="accent-royal-500"
                    />
                  </th>
                  <th className="table-th">User</th>
                  <th className="table-th">Contact</th>
                  <th className="table-th">Balance</th>
                  <th className="table-th">Stats</th>
                  <th className="table-th">Followers</th>
                  <th className="table-th">Compliance</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Risk</th>
                  <th className="table-th">Last Login</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleFields.map((u) => (
                  <tr key={u.id} className="table-tr">
                    <td className="table-td">
                      <input
                        type="checkbox"
                        checked={bulkIds.includes(u.id)}
                        onChange={(e) =>
                          setBulkIds((prev) =>
                            e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id)
                          )
                        }
                        className="accent-royal-500"
                      />
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <Avatar src={u.avatarUrl} name={u.username} size={34} />
                        <div>
                          <p className="font-semibold text-white">
                            {u.username}
                            {u.isOnline && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-success-400" />}
                          </p>
                          <p className="text-xs text-slate-500">#{u.rating}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <p>{u.email}</p>
                      <p className="text-xs text-slate-500">{u.phone ?? '—'} {u.country ? `· ${u.country}` : ''}</p>
                    </td>
                    <td className="table-td">
                      <span className="font-semibold text-gold-400">{formatKES(u.balance)}</span>
                    </td>
                    <td className="table-td">
                      <div className="flex flex-col text-xs">
                        <span className="text-slate-400">
                          {u.matchesPlayed} matches · {u.wins}W / {u.losses}L / {u.draws}D
                        </span>
                        <span className="text-slate-500">Win rate {u.winRate}%</span>
                      </div>
                    </td>
                    <td className="table-td">{u.followers} / {u.following}</td>
                    <td className="table-td">
                      <div className="flex flex-col gap-1">
                        <Badge status={u.kycStatus} />
                        <Badge tone={u.isVerified ? 'green' : 'slate'}>{u.isVerified ? 'Verified' : 'Not verified'}</Badge>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex flex-col gap-1">
                        <Badge status={u.accountStatus} tone={ACCOUNT_TONES[u.accountStatus]} />
                        {u.role === 'ADMIN' && <Badge tone="blue">{u.adminRole ?? 'ADMIN'}</Badge>}
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        <span className={`inline-block h-2 w-2 rounded-full ${u.riskStatus === 'CLEAR' ? 'bg-success-400' : u.riskStatus === 'FLAGGED' ? 'bg-orange-400' : u.riskStatus === 'UNDER_REVIEW' ? 'bg-gold-400' : 'bg-danger-400'}`} />
                        <span className="text-xs text-slate-400">{u.riskStatus}</span>
                      </div>
                    </td>
                    <td className="table-td text-xs text-slate-400">
                      {u.lastLoginAt ? timeAgo(u.lastLoginAt) : 'Never'}
                    </td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(u)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        <button onClick={() => setEditing(u)} title="Edit" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">✏️</button>
                        {u.accountStatus !== 'SUSPENDED' && (
                          <button onClick={() => setConfirmAction({ type: 'suspend', user: u })} title="Suspend" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">⏸</button>
                        )}
                        {u.accountStatus !== 'ACTIVE' && (
                          <button onClick={() => setConfirmAction({ type: 'activate', user: u })} title="Activate" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">▶️</button>
                        )}
                        {u.accountStatus !== 'BANNED' && (
                          <button onClick={() => setConfirmAction({ type: 'ban', user: u })} title="Ban" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">🚫</button>
                        )}
                        <button onClick={() => setResetTarget(u)} title="Reset password" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">🔑</button>
                        {u.role !== 'ADMIN' && (
                          <button onClick={() => setConfirmAction({ type: 'verify', user: u })} title="Verify" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">✅</button>
                        )}
                        <button onClick={() => setConfirmAction({ type: 'delete', user: u })} title="Delete" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data && (
            <Pagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              pageSize={data.pageSize}
              onPageChange={setPage}
              onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            />
          )}
        </>
      )}

      {/* View modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.username} subtitle="User details" size="lg">
        {selected && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4">
              <Avatar src={selected.avatarUrl} name={selected.username} size={64} />
              <div>
                <p className="text-lg font-bold text-white">{selected.username}</p>
                <p className="text-sm text-slate-400">{selected.email}</p>
                <div className="mt-1 flex gap-1">
                  <Badge status={selected.accountStatus} tone={ACCOUNT_TONES[selected.accountStatus]} />
                  <Badge status={selected.kycStatus} />
                </div>
              </div>
            </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                <div><p className="text-xs text-slate-500">Balance</p><p className="font-bold text-gold-400">{formatKES(selected.balance)}</p></div>
                <div><p className="text-xs text-slate-500">Rating</p><p className="font-bold text-white">{selected.rating}</p></div>
                <div><p className="text-xs text-slate-500">Matches</p><p className="font-bold text-white">{selected.matchesPlayed}</p></div>
                <div><p className="text-xs text-slate-500">Win Rate</p><p className="font-bold text-white">{selected.winRate}%</p></div>
                <div><p className="text-xs text-slate-500">Risk Status</p><div className="flex items-center gap-1"><span className={`inline-block h-2 w-2 rounded-full ${selected.riskStatus === 'CLEAR' ? 'bg-success-400' : selected.riskStatus === 'FLAGGED' ? 'bg-orange-400' : selected.riskStatus === 'UNDER_REVIEW' ? 'bg-gold-400' : 'bg-danger-400'}`} /><span className="text-sm text-white">{selected.riskStatus}</span></div></div>
                <div><p className="text-xs text-slate-500">Risk Score</p><p className="font-bold text-white">{selected.riskScore}/100</p></div>
                <div><p className="text-xs text-slate-500">Phone</p><p className="text-sm text-white">{selected.phone ?? '—'}</p></div>
                <div><p className="text-xs text-slate-500">Country</p><p className="text-sm text-white">{selected.country ?? '—'}</p></div>
              <div><p className="text-xs text-slate-500">Followers</p><p className="text-sm text-white">{selected.followers}</p></div>
              <div><p className="text-xs text-slate-500">Following</p><p className="text-sm text-white">{selected.following}</p></div>
            </div>
            <p className="text-xs text-slate-500 sm:col-span-2">
              Joined {formatDate(selected.createdAt)} {selected.lastLoginAt ? `· Last login ${timeAgo(selected.lastLoginAt)}` : ''}
            </p>
          </div>
        )}
      </Modal>

      {/* Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit User"
        subtitle={editing?.email}
        size="lg"
        footer={
          <>
            <button onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleEdit} className="btn-primary">Save Changes</button>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Username</label>
              <input className="input" value={editing.username} onChange={(e) => setEditing({ ...editing, username: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={editing.phone ?? ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value || null })} />
            </div>
            <div>
              <label className="label">Country</label>
              <input className="input" value={editing.country ?? ''} onChange={(e) => setEditing({ ...editing, country: e.target.value || null })} />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as 'USER' | 'ADMIN' })}>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div>
              <label className="label">Admin Role</label>
              <select
                className="input"
                value={editing.adminRole ?? ''}
                onChange={(e) => setEditing({ ...editing, adminRole: e.target.value || null })}
                disabled={editing.role !== 'ADMIN'}
              >
                <option value="">—</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="FINANCE_ADMIN">Finance Admin</option>
                <option value="SUPPORT_ADMIN">Support Admin</option>
                <option value="MODERATOR">Moderator</option>
                <option value="AI_REVIEWER">AI Reviewer</option>
              </select>
            </div>
            <div>
              <label className="label">KYC Status</label>
              <select className="input" value={editing.kycStatus} onChange={(e) => setEditing({ ...editing, kycStatus: e.target.value })}>
                <option value="UNVERIFIED">Unverified</option>
                <option value="PENDING">Pending</option>
                <option value="VERIFIED">Verified</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="label">Account Status</label>
              <select className="input" value={editing.accountStatus} onChange={(e) => setEditing({ ...editing, accountStatus: e.target.value })}>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="BANNED">Banned</option>
                <option value="PENDING_KYC">Pending KYC</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={editing.isVerified}
                onChange={(e) => setEditing({ ...editing, isVerified: e.target.checked })}
                className="accent-royal-500"
              />
              Verified account
            </label>
          </div>
        )}
      </Modal>

      {/* Reset password modal */}
      <Modal
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title="Reset Password"
        subtitle={resetTarget?.username}
        size="sm"
        footer={
          <>
            <button onClick={() => setResetTarget(null)} className="btn-secondary">Cancel</button>
            <button
              onClick={() => resetTarget && handleAction('reset', resetTarget)}
              className="btn-primary"
              disabled={!newPassword || newPassword.length < 6}
            >
              Reset Password
            </button>
          </>
        }
      >
        <label className="label">New Password (min 6 chars)</label>
        <input type="password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" />
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && handleAction(confirmAction.type, confirmAction.user)}
        title={confirmAction ? `Confirm ${confirmAction.type}` : ''}
        message={confirmAction ? `Are you sure you want to ${confirmAction.type} ${confirmAction.user.username}?` : ''}
        confirmLabel={confirmAction?.type === 'delete' ? 'Delete' : confirmAction?.type === 'ban' ? 'Ban' : confirmAction?.type ?? 'Confirm'}
        danger={confirmAction?.type === 'delete' || confirmAction?.type === 'ban'}
      />
    </div>
  );
}

