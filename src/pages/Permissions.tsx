import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFetch } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';

interface Admin {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN';
  adminRole: string | null;
  accountStatus: string;
  createdAt: string;
}

interface RoleRow {
  role: string;
}

const ROLE_TONES: Record<string, 'purple' | 'blue' | 'gold' | 'orange' | 'green' | 'slate'> = {
  SUPER_ADMIN: 'purple',
  FINANCE_ADMIN: 'gold',
  SUPPORT_ADMIN: 'blue',
  MODERATOR: 'orange',
  AI_REVIEWER: 'green',
};

export default function PermissionsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { user: current } = useAuth();
  const [changing, setChanging] = useState<{ id: string; username: string; currentRole: string | null } | null>(null);
  const [newRole, setNewRole] = useState('');

  const { data: admins, isLoading } = useFetch<Admin[]>(['admin', 'permissions', 'admins'], '/admin/permissions/admins');
  const { data: roles } = useFetch<RoleRow[]>(['admin', 'permissions', 'roles'], '/admin/permissions/roles');

  const handleRoleChange = async () => {
    if (!changing) return;
    try {
      await api.patch(`/admin/permissions/users/${changing.id}/role`, {
        adminRole: newRole || undefined,
        role: newRole ? 'ADMIN' : 'USER',
      });
      toast.success(`Role updated for ${changing.username}`);
      qc.invalidateQueries({ queryKey: ['admin', 'permissions'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Role update failed');
    } finally {
      setChanging(null);
      setNewRole('');
    }
  };

  const isSelf = (id: string) => current?.id === id;

  return (
    <div>
      <PageHeader title="Permissions" subtitle="Manage admin roles and access control" />

      {isLoading ? (
        <Loader label="Loading admins…" />
      ) : !admins?.length ? (
        <EmptyState icon="🔐" title="No admins" message="There are no admin accounts yet." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="card overflow-x-auto !p-0 lg:col-span-2">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Admin</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={a.avatarUrl} name={a.username} size={32} />
                        <div>
                          <p className="font-semibold text-white">{a.username} {isSelf(a.id) && <span className="text-xs text-slate-500">(you)</span>}</p>
                          <p className="text-xs text-slate-500">{a.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <Badge status={a.adminRole ?? 'ADMIN'} tone={a.adminRole ? ROLE_TONES[a.adminRole] ?? 'blue' : 'blue'}>
                        {a.adminRole ?? 'ADMIN'}
                      </Badge>
                    </td>
                    <td className="table-td"><Badge status={a.accountStatus} /></td>
                    <td className="table-td">
                      {!isSelf(a.id) && (
                        <button
                          onClick={() => { setChanging({ id: a.id, username: a.username, currentRole: a.adminRole }); setNewRole(a.adminRole ?? ''); }}
                          className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700"
                        >
                          Change Role
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4">
            <div className="card">
              <h3 className="mb-3 text-sm font-bold text-white">Roles</h3>
              <div className="space-y-2">
                {(roles ?? []).map((r) => (
                  <div key={r.role} className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-800/50 px-3 py-2">
                    <Badge status={r.role} tone={ROLE_TONES[r.role] ?? 'blue'}>{r.role.replace(/_/g, ' ')}</Badge>
                    <span className="text-xs text-slate-500">{r.role === 'SUPER_ADMIN' ? 'Full access' : 'Limited access'}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="mb-2 text-sm font-bold text-white">Note</h3>
              <p className="text-xs leading-relaxed text-slate-400">
                Only a <b className="text-purple-400">SUPER_ADMIN</b> can assign or revoke admin roles.
                You cannot change your own role. All role changes are recorded in the audit log.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Change role modal */}
      {changing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm" onClick={() => setChanging(null)} />
          <div className="card relative w-full max-w-md !p-0 shadow-glow">
            <div className="flex items-start justify-between border-b border-navy-700 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-white">Change Role</h3>
                <p className="mt-0.5 text-sm text-slate-400">{changing.username}</p>
              </div>
              <button onClick={() => setChanging(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white">✕</button>
            </div>
            <div className="space-y-4 px-5 py-4">
              <div>
                <label className="label">Admin Role</label>
                <select className="input" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                  <option value="">— Remove admin (set to USER) —</option>
                  {(roles ?? []).map((r) => (
                    <option key={r.role} value={r.role}>{r.role.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-navy-700 px-5 py-4">
              <button onClick={() => setChanging(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleRoleChange} className="btn-primary">Save Role</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

