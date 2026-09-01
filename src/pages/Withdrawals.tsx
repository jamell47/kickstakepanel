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
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatKES, formatDate } from '@/lib/format';

interface Withdrawal {
  id: string;
  userId: string;
  user: { id: string; username: string; avatarUrl: string | null; email: string; phone: string | null } | null;
  phone: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: string;
  reference: string | null;
  transactionReference: string | null;
  idempotencyKey: string | null;
  processedById: string | null;
  processedBy: { id: string; username: string; avatarUrl: string | null } | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  approvedAt: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ListResponse {
  items: Withdrawal[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

const STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REVERSED', label: 'Reversed' },
];

export default function WithdrawalsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Withdrawal | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ id: string; action: string; label: string; message: string } | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'withdrawals', status, debounced, String(page), String(pageSize)],
    `/admin/withdrawals?status=${status}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  const { data: detail } = useFetch<{ withdrawal: Withdrawal }>(
    ['admin', 'withdrawal', selected?.id].filter(Boolean) as string[],
    selected ? `/admin/withdrawals/${selected.id}` : '',
    !!selected
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', 'withdrawals'] });

  const handleAction = async (id: string, action: string, payload?: Record<string, string>) => {
    try {
      await api.post(`/admin/withdrawals/${id}/${action}`, payload);
      toast.success(`Withdrawal ${action.replace('mark-', 'marked ')} successful`);
      invalidate();
      setConfirmAction(null);
      setSelected(null);
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Withdrawals"
        subtitle={`${data?.total ?? 0} withdrawal requests`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search user / phone / reference…"
              className="input !w-64"
            />
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading withdrawals…" />
      ) : !items.length ? (
        <EmptyState icon="📤" title="No withdrawals" message="There are no withdrawal requests matching your filters." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Amount</th>
                  <th className="table-th">Fee</th>
                  <th className="table-th">Net</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Requested</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((w) => (
                  <tr key={w.id} className="table-tr cursor-pointer" onClick={() => setSelected(w)}>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={w.user?.avatarUrl} name={w.user?.username} size={28} />
                        <div>
                          <span className="text-sm">{w.user?.username ?? '—'}</span>
                          <p className="text-xs text-slate-500">{w.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(w.amount)}</td>
                    <td className="table-td text-xs text-slate-400">{formatKES(w.fee)}</td>
                    <td className="table-td font-semibold text-white">{formatKES(w.netAmount)}</td>
                    <td className="table-td"><Badge status={w.status} /></td>
                    <td className="table-td text-xs text-slate-400">{formatDate(w.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        {w.status === 'PENDING' && (
                          <>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'approve', label: 'Confirm Approval', message: `Approve withdrawal of KES ${formatKES(w.netAmount)} for ${w.user?.username ?? 'user'}? This will deduct KES ${formatKES(w.netAmount)} from their wallet.` })} className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">Approve</button>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'reject', label: 'Reject Withdrawal', message: `Reject withdrawal for ${w.user?.username ?? 'user'}?` })} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">Reject</button>
                          </>
                        )}
                        {w.status === 'APPROVED' && (
                          <>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'mark-processing', label: 'Mark Processing', message: `Mark withdrawal ${w.id} as processing?` })} className="rounded-lg border border-royal-500/30 bg-royal-500/10 px-2 py-1 text-xs text-royal-400 hover:bg-royal-500/20">Processing</button>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'mark-paid', label: 'Mark as Paid', message: `Confirm payment of KES ${formatKES(w.netAmount)} to ${w.user?.username ?? 'user'}?` })} className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">Paid</button>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'reverse', label: 'Reverse Withdrawal', message: `Reverse withdrawal and refund KES ${formatKES(w.netAmount)} to ${w.user?.username ?? 'user'}?` })} className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-xs text-orange-400 hover:bg-orange-500/20">Reverse</button>
                          </>
                        )}
                        {w.status === 'PROCESSING' && (
                          <>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'mark-paid', label: 'Mark as Paid', message: `Confirm payment of KES ${formatKES(w.netAmount)} to ${w.user?.username ?? 'user'}?` })} className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">Paid</button>
                            <button onClick={() => setConfirmAction({ id: w.id, action: 'fail', label: 'Mark Failed', message: `Mark withdrawal as failed?` })} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">Fail</button>
                          </>
                        )}
                        {['REJECTED', 'FAILED', 'CANCELLED'].includes(w.status) && (
                          <button onClick={() => setConfirmAction({ id: w.id, action: 'retry', label: 'Retry', message: `Retry withdrawal ${w.id}?` })} className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">Retry</button>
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
        onClose={() => { setSelected(null); setNotesDraft(''); }}
        title="Withdrawal Details"
        subtitle={selected?.id}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => { setSelected(null); setNotesDraft(''); }} className="btn-secondary">Close</button>
            {detail?.withdrawal && (
              <button onClick={async () => {
                await api.post(`/admin/withdrawals/${detail.withdrawal.id}/notes`, { notes: notesDraft });
                toast.success('Notes saved');
                invalidate();
                setSelected(null);
              }} className="btn-primary">Save Notes</button>
            )}
          </div>
        }
      >
        {detail?.withdrawal ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-navy-700 bg-navy-900/50 p-4">
              <Avatar src={detail.withdrawal.user?.avatarUrl} name={detail.withdrawal.user?.username} size={48} />
              <div>
                <p className="font-semibold text-white">{detail.withdrawal.user?.username ?? 'Unknown'}</p>
                <p className="text-xs text-slate-400">{detail.withdrawal.user?.email ?? '—'}</p>
                <p className="text-xs text-slate-500">{detail.withdrawal.user?.phone ?? '—'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Amount</p>
                <p className="font-semibold text-gold-400">{formatKES(detail.withdrawal.amount)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Fee</p>
                <p className="font-semibold text-white">{formatKES(detail.withdrawal.fee)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Net Amount</p>
                <p className="font-semibold text-success-400">{formatKES(detail.withdrawal.netAmount)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-900/50 p-3">
                <p className="text-xs text-slate-500">Status</p>
                <Badge status={detail.withdrawal.status} />
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="text-white">{detail.withdrawal.phone}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Reference</span><span className="text-white">{detail.withdrawal.reference ?? '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Txn Reference</span><span className="text-white">{detail.withdrawal.transactionReference ?? '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Idempotency Key</span><span className="text-xs text-slate-400">{detail.withdrawal.idempotencyKey ?? '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Processed By</span><span className="text-white">{detail.withdrawal.processedBy?.username ?? '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Requested At</span><span className="text-white">{formatDate(detail.withdrawal.createdAt)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Approved At</span><span className="text-white">{detail.withdrawal.approvedAt ? formatDate(detail.withdrawal.approvedAt) : '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Processed At</span><span className="text-white">{detail.withdrawal.processedAt ? formatDate(detail.withdrawal.processedAt) : '—'}</span></div>
              {detail.withdrawal.rejectionReason && (
                <div className="flex justify-between"><span className="text-slate-500">Rejection Reason</span><span className="text-danger-400">{detail.withdrawal.rejectionReason}</span></div>
              )}
            </div>
            <div>
              <label className="label">Admin Notes</label>
              <textarea
                className="input"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add private notes about this withdrawal…"
              />
            </div>
          </div>
        ) : (
          <Loader label="Loading details…" />
        )}
      </Modal>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <Modal
          open={!!confirmAction}
          onClose={() => setConfirmAction(null)}
          title={confirmAction.label}
          size="sm"
          footer={
            <>
              <button onClick={() => setConfirmAction(null)} className="btn-secondary">Cancel</button>
              <button
                onClick={() => handleAction(confirmAction.id, confirmAction.action)}
                className={confirmAction.action === 'reject' || confirmAction.action === 'fail' ? 'btn-danger' : 'btn-primary'}
              >
                Confirm
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-300">{confirmAction.message}</p>
        </Modal>
      )}
    </div>
  );
}
