import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFetch } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatKES, formatDate } from '@/lib/format';

interface Review {
  id: string;
  matchId: string;
  match: {
    id: string;
    title: string;
    gameMode: string;
    platform: string;
    entryFee: number;
    prizePool: number;
    status: string;
    winnerId: string | null;
  } | null;
  reviewer: { id: string; username: string } | null;
  confidence: number;
  screenshots: string | null;
  playerNames: string | null;
  scores: string | null;
  suggestedWinner: string | null;
  status: string;
  createdAt: string;
}

interface ListResponse {
  items: Review[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

function parseJson(s: string | null): unknown {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export default function AiRefereePage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Review | null>(null);
  const [confirm, setConfirm] = useState<{ type: 'approve' | 'reject' | 'manual'; item: Review } | null>(null);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'ai-reviews', status, String(page), String(pageSize)],
    `/admin/ai-reviews?status=${status}&page=${page}&pageSize=${pageSize}`
  );

  const handleAction = async (type: string, r: Review) => {
    try {
      await api.post(`/admin/ai-reviews/${r.id}/${type}`);
      toast.success(`Review ${type === 'manual-review' ? 'sent to manual review' : type + 'd'}`);
      qc.invalidateQueries({ queryKey: ['admin', 'ai-reviews'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirm(null);
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="AI Referee"
        subtitle={`${data?.total ?? 0} AI reviews`}
        actions={
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="MANUAL_REVIEW">Manual Review</option>
          </select>
        }
      />

      {isLoading ? (
        <Loader label="Loading AI reviews…" />
      ) : !items.length ? (
        <EmptyState icon="🤖" title="No AI reviews" message="There are no AI reviews to display." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Match</th>
                  <th className="table-th">Confidence</th>
                  <th className="table-th">Suggested Winner</th>
                  <th className="table-th">Reviewer</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="table-tr">
                    <td className="table-td">
                      <p className="font-semibold text-white">{r.match?.title ?? '—'}</p>
                      <p className="text-xs text-slate-500">{r.match ? `${r.match.gameMode} · ${r.match.platform}` : ''}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-navy-700">
                          <div
                            className={`h-full rounded-full ${r.confidence >= 0.8 ? 'bg-success-400' : r.confidence >= 0.5 ? 'bg-gold-400' : 'bg-danger-400'}`}
                            style={{ width: `${Math.min(100, r.confidence * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-400">{(r.confidence * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="table-td text-xs text-slate-400">{r.suggestedWinner ?? '—'}</td>
                    <td className="table-td text-sm">{r.reviewer?.username ?? '—'}</td>
                    <td className="table-td"><Badge status={r.status} /></td>
                    <td className="table-td text-xs text-slate-400">{formatDate(r.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(r)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        {r.status === 'PENDING' && (
                          <>
                            <button onClick={() => setConfirm({ type: 'approve', item: r })} title="Approve" className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">✓</button>
                            <button onClick={() => setConfirm({ type: 'reject', item: r })} title="Reject" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">✕</button>
                            <button onClick={() => setConfirm({ type: 'manual', item: r })} title="Manual review" className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-2 py-1 text-xs text-gold-400 hover:bg-gold-500/20">👤</button>
                          </>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="AI Review Details" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Confidence</p>
                <p className="text-lg font-bold text-white">{(selected.confidence * 100).toFixed(0)}%</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Suggested Winner</p>
                <p className="text-sm font-semibold text-success-400">{selected.suggestedWinner ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Match Status</p>
                <Badge status={selected.match?.status ?? ''} />
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Prize Pool</p>
                <p className="text-sm font-bold text-gold-400">{formatKES(selected.match?.prizePool ?? 0)}</p>
              </div>
            </div>

            {selected.scores && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Scores</h4>
                <pre className="rounded-xl border border-navy-700 bg-navy-950 p-3 text-xs text-slate-300">
                  {JSON.stringify(parseJson(selected.scores), null, 2)}
                </pre>
              </div>
            )}
            {selected.playerNames && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Players</h4>
                <pre className="rounded-xl border border-navy-700 bg-navy-950 p-3 text-xs text-slate-300">
                  {JSON.stringify(parseJson(selected.playerNames), null, 2)}
                </pre>
              </div>
            )}
            {selected.screenshots && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Screenshots</h4>
                <pre className="rounded-xl border border-navy-700 bg-navy-950 p-3 text-xs text-slate-300">
                  {JSON.stringify(parseJson(selected.screenshots), null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && handleAction(confirm.type, confirm.item)}
        title={confirm ? `Confirm ${confirm.type}` : ''}
        message={
          confirm?.type === 'approve'
            ? 'Approve this AI review? If a winner is suggested and the match has no winner, the prize will be paid out.'
            : confirm?.type === 'reject'
              ? 'Reject this AI review?'
              : 'Send this review to manual review?'
        }
        confirmLabel={confirm?.type === 'approve' ? 'Approve' : confirm?.type === 'reject' ? 'Reject' : 'Manual Review'}
        danger={confirm?.type === 'reject'}
      />
    </div>
  );
}

