import { useState } from 'react';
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
import { formatKES, formatDate } from '@/lib/format';

interface RiskUser {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  balance: number;
  role: string;
  adminRole: string | null;
  accountStatus: string;
  riskStatus: string;
  riskScore: number;
  totalDeposits: number;
  totalWithdrawals: number;
  disputeCount: number;
  withdrawalCount: number;
  createdAt: string;
}

interface ListResponse {
  items: RiskUser[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

const RISK_STATUSES = ['CLEAR', 'FLAGGED', 'UNDER_REVIEW', 'RESTRICTED'];

export default function RiskPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [riskStatus, setRiskStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<RiskUser | null>(null);
  const [actionState, setActionState] = useState<{ action: string; reason?: string } | null>(null);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'risk', riskStatus, debounced, String(page), String(pageSize)],
    `/admin/risk?riskStatus=${riskStatus}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  const { data: detail } = useFetch<any>(
    ['admin', 'risk', selected?.id].filter(Boolean) as string[],
    selected ? `/admin/risk/${selected.id}` : '',
    !!selected
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', 'risk'] });

  const handleAction = async (action: string) => {
    if (!selected) return;
    try {
      if (action === 'restrict' || action === 'clear') {
        await api.post(`/admin/risk/${selected.id}/${action}`, actionState ? { reason: actionState.reason } : {});
      }
      toast.success(`User ${action} successful`);
      invalidate();
      setSelected(null);
      setActionState(null);
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Fraud & Risk"
        subtitle={`${data?.total ?? 0} users monitored`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search username / email / phone…"
              className="input !w-64"
            />
            <select value={riskStatus} onChange={(e) => { setRiskStatus(e.target.value); setPage(1); }} className="input !w-44">
              <option value="">All Statuses</option>
              {RISK_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading risk data…" />
      ) : !items.length ? (
        <EmptyState icon="🛡️" title="No flagged users" message="All users appear clear." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Balance</th>
                  <th className="table-th">Risk Status</th>
                  <th className="table-th">Risk Score</th>
                  <th className="table-th">Deposits</th>
                  <th className="table-th">Withdrawals</th>
                  <th className="table-th">Disputes</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="table-tr cursor-pointer" onClick={() => setSelected(u)}>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={u.avatarUrl} name={u.username} size={28} />
                        <div>
                          <span className="text-sm">{u.username}</span>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(u.balance)}</td>
                    <td className="table-td"><Badge status={u.riskStatus} /></td>
                    <td className="table-td">
                      <span className={`font-semibold ${u.riskScore >= 70 ? 'text-danger-400' : u.riskScore >= 40 ? 'text-orange-400' : 'text-success-400'}`}>
                        {u.riskScore}
                      </span>
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatKES(u.totalDeposits)}</td>
                    <td className="table-td text-xs text-slate-400">{formatKES(u.totalWithdrawals)}</td>
                    <td className="table-td text-xs text-slate-400">{u.disputeCount}</td>
                    <td className="table-td">
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        {u.riskStatus === 'CLEAR' && (
                          <button onClick={() => setSelected(u)} className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-xs text-orange-400 hover:bg-orange-500/20">Flag</button>
                        )}
                        {u.riskStatus !== 'RESTRICTED' && (
                          <button onClick={() => { setSelected(u); setActionState({ action: 'restrict', reason: '' }); }} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">Restrict</button>
                        )}
                        {u.riskStatus !== 'CLEAR' && (
                          <button onClick={() => { setSelected(u); setActionState({ action: 'clear' }); }} className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">Clear</button>
                        )}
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

      {/* Detail Modal */}
      <Modal
        open={!!selected}
        onClose={() => { setSelected(null); setActionState(null); }}
        title="Risk Profile"
        subtitle={selected?.username}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => { setSelected(null); setActionState(null); }} className="btn-secondary">Close</button>
            {selected && selected.riskStatus === 'CLEAR' && (
              <button onClick={() => setActionState({ action: 'restrict', reason: '' })} className="btn-danger">Flag User</button>
            )}
            {selected && selected.riskStatus !== 'RESTRICTED' && (
              <button onClick={() => setActionState({ action: 'restrict', reason: '' })} className="btn-danger">Restrict</button>
            )}
            {selected && selected.riskStatus !== 'CLEAR' && (
              <button onClick={() => handleAction('clear')} className="btn-primary">Clear Risk</button>
            )}
          </div>
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={detail.user?.avatarUrl} name={detail.user?.username} size={48} />
              <div>
                <p className="font-semibold text-white">{detail.user?.username}</p>
                <p className="text-xs text-slate-400">{detail.user?.email}</p>
                <p className="text-xs text-slate-500">{detail.user?.phone}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Risk Status</p>
                <Badge status={detail.user?.riskStatus} />
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Risk Score</p>
                <p className={`font-semibold ${(detail.user?.riskScore ?? 0) >= 70 ? 'text-danger-400' : (detail.user?.riskScore ?? 0) >= 40 ? 'text-orange-400' : 'text-success-400'}`}>
                  {detail.user?.riskScore ?? 0} / 100
                </p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Total Deposits</p>
                <p className="font-semibold text-success-400">{formatKES(detail.totalDeposits)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Total Withdrawals</p>
                <p className="font-semibold text-danger-400">{formatKES(detail.totalWithdrawals)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Disputes</p>
                <p className="font-semibold text-white">{detail.disputeCount}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Account Status</p>
                <Badge status={detail.user?.accountStatus} />
              </div>
            </div>
            <div>
              <p className="label mb-2">Recent Transactions</p>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-navy-700 bg-navy-900/50 p-2">
                {(detail.transactions ?? []).slice(0, 10).map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-navy-800">
                    <div>
                      <p className="text-xs font-medium text-white">{tx.type}</p>
                      <p className="text-[10px] text-slate-500">{formatDate(tx.createdAt)}</p>
                    </div>
                    <span className={`text-xs font-semibold ${tx.amount > 0 ? 'text-success-400' : 'text-danger-400'}`}>
                      {tx.amount > 0 ? '+' : ''}{formatKES(tx.amount)}
                    </span>
                  </div>
                ))}
                {(!detail.transactions || !detail.transactions.length) && (
                  <p className="text-center text-xs text-slate-500">No transactions</p>
                )}
              </div>
            </div>
            {actionState?.action === 'restrict' && (
              <div>
                <label className="label">Reason for restriction</label>
                <textarea
                  className="input"
                  rows={3}
                  value={actionState.reason ?? ''}
                  onChange={(e) => setActionState({ ...actionState, reason: e.target.value })}
                  placeholder="Document the reason for restricting this user…"
                />
              </div>
            )}
          </div>
        ) : (
          <Loader label="Loading risk profile…" />
        )}
      </Modal>
    </div>
  );
}
