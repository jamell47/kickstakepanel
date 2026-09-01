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

interface Challenge {
  id: string;
  creator: { id: string; username: string; avatarUrl: string | null } | null;
  opponent: { id: string; username: string; avatarUrl: string | null } | null;
  stake: number;
  status: string;
  winner: { id: string; username: string } | null;
  createdAt: string;
  completedAt: string | null;
}

interface ListResponse {
  items: Challenge[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function ChallengesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Challenge | null>(null);
  const [forceComplete, setForceComplete] = useState<Challenge | null>(null);
  const [winnerId, setWinnerId] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ type: 'cancel' | 'refund'; item: Challenge } | null>(null);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'challenges', status, String(page), String(pageSize)],
    `/admin/challenges?status=${status}&page=${page}&pageSize=${pageSize}`
  );

  const runAction = async (url: string, body?: Record<string, unknown>) => {
    const res = await api.post(url, body ?? {});
    return res.data?.data;
  };

  const handleAction = async (type: string, c: Challenge) => {
    try {
      await runAction(`/admin/challenges/${c.id}/${type}`);
      toast.success(`Challenge ${type}d`);
      qc.invalidateQueries({ queryKey: ['admin', 'challenges'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirmAction(null);
    }
  };

  const handleForceComplete = async () => {
    if (!forceComplete) return;
    try {
      await runAction(`/admin/challenges/${forceComplete.id}/force-complete`, {
        winnerId: winnerId || forceComplete.creator?.id,
      });
      toast.success('Challenge completed');
      qc.invalidateQueries({ queryKey: ['admin', 'challenges'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setForceComplete(null);
      setWinnerId('');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Challenges"
        subtitle={`${data?.total ?? 0} challenges`}
        actions={
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        }
      />

      {isLoading ? (
        <Loader label="Loading challenges…" />
      ) : !items.length ? (
        <EmptyState icon="⚔️" title="No challenges" message="There are no challenges to display." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Creator</th>
                  <th className="table-th">Opponent</th>
                  <th className="table-th">Stake</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Winner</th>
                  <th className="table-th">Created</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={c.creator?.avatarUrl} name={c.creator?.username} size={30} />
                        <span className="font-medium text-white">{c.creator?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={c.opponent?.avatarUrl} name={c.opponent?.username} size={30} />
                        <span className="font-medium text-white">{c.opponent?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(c.stake)}</td>
                    <td className="table-td"><Badge status={c.status} /></td>
                    <td className="table-td">
                      {c.winner ? (
                        <span className="text-success-400">🏆 {c.winner.username}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatDate(c.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(c)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        {['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(c.status) && (
                          <>
                            <button onClick={() => setConfirmAction({ type: 'cancel', item: c })} title="Cancel & refund" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">✖</button>
                            <button onClick={() => setForceComplete(c)} title="Force complete" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">🏁</button>
                          </>
                        )}
                        {c.status === 'PENDING' && (
                          <button onClick={() => setConfirmAction({ type: 'refund', item: c })} title="Refund" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">💰</button>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Challenge details" size="md">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                <p className="text-xs text-slate-500">Creator</p>
                <p className="font-semibold text-white">{selected.creator?.username ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                <p className="text-xs text-slate-500">Opponent</p>
                <p className="font-semibold text-white">{selected.opponent?.username ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                <p className="text-xs text-slate-500">Stake</p>
                <p className="font-bold text-gold-400">{formatKES(selected.stake)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                <p className="text-xs text-slate-500">Status</p>
                <Badge status={selected.status} />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Created {formatDate(selected.createdAt)}
              {selected.completedAt ? ` · Completed ${formatDate(selected.completedAt)}` : ''}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!forceComplete}
        onClose={() => { setForceComplete(null); setWinnerId(''); }}
        title="Force Complete Challenge"
        subtitle={forceComplete ? `Stake: ${formatKES(forceComplete.stake)}` : ''}
        size="sm"
        footer={
          <>
            <button onClick={() => { setForceComplete(null); setWinnerId(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleForceComplete} className="btn-primary">Complete</button>
          </>
        }
      >
        <label className="label">Winner</label>
        <select className="input" value={winnerId || forceComplete?.creator?.id} onChange={(e) => setWinnerId(e.target.value)}>
          {forceComplete?.creator && <option value={forceComplete.creator.id}>{forceComplete.creator.username}</option>}
          {forceComplete?.opponent && <option value={forceComplete.opponent.id}>{forceComplete.opponent.username}</option>}
        </select>
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && handleAction(confirmAction.type, confirmAction.item)}
        title={confirmAction ? `Confirm ${confirmAction.type}` : ''}
        message={confirmAction ? `Are you sure you want to ${confirmAction.type} this challenge?` : ''}
        confirmLabel={confirmAction?.type === 'cancel' ? 'Cancel & Refund' : 'Refund'}
        danger={confirmAction?.type === 'cancel'}
      />
    </div>
  );
}

