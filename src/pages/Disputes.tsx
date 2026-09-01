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
import { formatKES, formatDate, timeAgo } from '@/lib/format';

interface Dispute {
  id: string;
  matchId: string;
  match: { id: string; title: string; entryFee: number; prizePool: number; status: string } | null;
  reporter: { id: string; username: string; avatarUrl: string | null } | null;
  playerOne: { id: string; username: string; avatarUrl: string | null } | null;
  playerTwo: { id: string; username: string; avatarUrl: string | null } | null;
  winner: { id: string; username: string } | null;
  reason: string;
  evidence: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
}

interface ListResponse {
  items: Dispute[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function DisputesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Dispute | null>(null);
  const [declare, setDeclare] = useState<Dispute | null>(null);
  const [winnerId, setWinnerId] = useState('');
  const [confirm, setConfirm] = useState<{ type: 'refund' | 'escalate' | 'close'; item: Dispute } | null>(null);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'disputes', status, String(page), String(pageSize)],
    `/admin/disputes?status=${status}&page=${page}&pageSize=${pageSize}`
  );

  const handleAction = async (type: string, d: Dispute) => {
    try {
      await api.post(`/admin/disputes/${d.id}/${type}`);
      toast.success(`Dispute ${type}d`);
      qc.invalidateQueries({ queryKey: ['admin', 'disputes'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirm(null);
    }
  };

  const handleDeclare = async () => {
    if (!declare || !winnerId) return;
    try {
      await api.post(`/admin/disputes/${declare.id}/declare-winner`, { winnerId });
      toast.success('Winner declared');
      qc.invalidateQueries({ queryKey: ['admin', 'disputes'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setDeclare(null);
      setWinnerId('');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Dispute Center"
        subtitle={`${data?.total ?? 0} disputes`}
        actions={
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
            <option value="ESCALATED">Escalated</option>
            <option value="CLOSED">Closed</option>
          </select>
        }
      />

      {isLoading ? (
        <Loader label="Loading disputes…" />
      ) : !items.length ? (
        <EmptyState icon="⚖️" title="No disputes" message="There are no disputes to display." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Match</th>
                  <th className="table-th">Reporter</th>
                  <th className="table-th">Players</th>
                  <th className="table-th">Reason</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id} className="table-tr">
                    <td className="table-td">
                      <p className="font-semibold text-white">{d.match?.title ?? '—'}</p>
                      <p className="text-xs text-slate-500">{d.match ? formatKES(d.match.prizePool) : ''}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={d.reporter?.avatarUrl} name={d.reporter?.username} size={26} />
                        <span className="text-sm">{d.reporter?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-1 text-xs">
                        <span className="text-slate-300">{d.playerOne?.username ?? '—'}</span>
                        <span className="text-slate-500">vs</span>
                        <span className="text-slate-300">{d.playerTwo?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">
                      <p className="max-w-[200px] truncate text-xs text-slate-400">{d.reason}</p>
                    </td>
                    <td className="table-td"><Badge status={d.status} /></td>
                    <td className="table-td text-xs text-slate-400">{timeAgo(d.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(d)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        {d.status === 'OPEN' && (
                          <>
                            <button onClick={() => setDeclare(d)} title="Declare winner" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">🏆</button>
                            <button onClick={() => setConfirm({ type: 'refund', item: d })} title="Refund both" className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-2 py-1 text-xs text-gold-400 hover:bg-gold-500/20">💰</button>
                            <button onClick={() => setConfirm({ type: 'escalate', item: d })} title="Escalate" className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-xs text-orange-400 hover:bg-orange-500/20">⬆</button>
                          </>
                        )}
                        {['OPEN', 'ESCALATED'].includes(d.status) && (
                          <button onClick={() => setConfirm({ type: 'close', item: d })} title="Close" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">✖</button>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Dispute Details" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Match</p>
                <p className="text-sm font-semibold text-white">{selected.match?.title ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Prize Pool</p>
                <p className="text-sm font-bold text-gold-400">{formatKES(selected.match?.prizePool ?? 0)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Status</p>
                <Badge status={selected.status} />
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Winner</p>
                <p className="text-sm text-white">{selected.winner ? `🏆 ${selected.winner.username}` : '—'}</p>
              </div>
            </div>

            <div>
              <h4 className="mb-1 text-sm font-bold text-white">Reason</h4>
              <p className="text-sm text-slate-300">{selected.reason}</p>
            </div>

            {selected.evidence && (
              <div>
                <h4 className="mb-1 text-sm font-bold text-white">Evidence</h4>
                <p className="whitespace-pre-wrap rounded-xl border border-navy-700 bg-navy-950 p-3 text-xs text-slate-300">{selected.evidence}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <Avatar src={selected.playerOne?.avatarUrl} name={selected.playerOne?.username} size={28} />
                <span className="text-sm text-white">{selected.playerOne?.username ?? '—'}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <Avatar src={selected.playerTwo?.avatarUrl} name={selected.playerTwo?.username} size={28} />
                <span className="text-sm text-white">{selected.playerTwo?.username ?? '—'}</span>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Reported by {selected.reporter?.username ?? '—'} · {formatDate(selected.createdAt)}
              {selected.resolvedAt ? ` · Resolved ${formatDate(selected.resolvedAt)}` : ''}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!declare}
        onClose={() => { setDeclare(null); setWinnerId(''); }}
        title="Declare Winner"
        subtitle={declare?.match?.title}
        size="sm"
        footer={
          <>
            <button onClick={() => { setDeclare(null); setWinnerId(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleDeclare} className="btn-primary" disabled={!winnerId}>Declare</button>
          </>
        }
      >
        <label className="label">Select winner</label>
        <select className="input" value={winnerId} onChange={(e) => setWinnerId(e.target.value)}>
          <option value="">— Choose player —</option>
          {declare?.playerOne && <option value={declare.playerOne.id}>{declare.playerOne.username}</option>}
          {declare?.playerTwo && <option value={declare.playerTwo.id}>{declare.playerTwo.username}</option>}
        </select>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && handleAction(confirm.type, confirm.item)}
        title={confirm ? `Confirm ${confirm.type}` : ''}
        message={
          confirm?.type === 'refund'
            ? 'Refund entry fees to both players and resolve this dispute?'
            : confirm?.type === 'escalate'
              ? 'Escalate this dispute to senior staff?'
              : 'Close this dispute without any payout?'
        }
        confirmLabel={confirm?.type === 'refund' ? 'Refund Both' : confirm?.type === 'escalate' ? 'Escalate' : 'Close'}
        danger={confirm?.type === 'close'}
      />
    </div>
  );
}

