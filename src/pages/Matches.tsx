import { useState, useEffect } from 'react';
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

interface Match {
  id: string;
  title: string;
  gameMode: string;
  platform: string;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  status: string;
  creator: { id: string; username: string; avatarUrl: string | null } | null;
  winner: { id: string; username: string } | null;
  winnerId: string | null;
  playerCount: number;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  countdownStartedAt: string | null;
  expiresAt: string | null;
  resultSubmissionStartedAt: string | null;
  resultSubmissionEndsAt: string | null;
  players: Array<{
    id: string;
    userId: string;
    score: number | null;
    result: string | null;
    user: { id: string; username: string; avatarUrl: string | null } | null;
  }>;
  aiReviews: Array<{ id: string; status: string; confidence: number }>;
  evidence?: Array<{ id: string; userId: string; type: string; url: string; createdAt: string; user?: { username: string } | null }>;
  resultSubmissions?: Array<{ id: string; userId: string; result: string; submittedAt: string; user?: { username: string } | null }>;
}

interface ListResponse {
  items: Match[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function MatchesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [gameMode, setGameMode] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Match | null>(null);
  const [override, setOverride] = useState<Match | null>(null);
  const [winnerId, setWinnerId] = useState('');
  const [confirmRefund, setConfirmRefund] = useState<Match | null>(null);
  const [reviewDecision, setReviewDecision] = useState<Match | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<string>('PLAYER_A_WON');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [fairPlayMatch, setFairPlayMatch] = useState<Match | null>(null);
  const [fairPlayUserId, setFairPlayUserId] = useState('');
  const [fairPlayType, setFairPlayType] = useState('SUSPICIOUS_EVIDENCE');
  const [fairPlayReason, setFairPlayReason] = useState('');
  const [reviewEvidence, setReviewEvidence] = useState<Array<{ id: string; userId: string; type: string; url: string; createdAt: string; user?: { username: string } | null }>>([]);
  const [reviewSubmissions, setReviewSubmissions] = useState<Array<{ id: string; userId: string; result: string; submittedAt: string; user?: { username: string } | null }>>([]);

  const { data, isLoading, error, isError } = useFetch<ListResponse>(
    ['admin', 'matches', status, gameMode, debounced, String(page), String(pageSize)],
    `/admin/matches?status=${status}&gameMode=${gameMode}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  // Fetch evidence and submissions when review modal opens
  useEffect(() => {
    if (!reviewDecision) {
      setReviewEvidence([]);
      setReviewSubmissions([]);
      return;
    }
    let mounted = true;
    const fetchReviewData = async () => {
      try {
        const [evidenceRes, submissionsRes] = await Promise.all([
          api.get(`/admin/matches/${reviewDecision.id}/evidence`),
          api.get(`/admin/matches/${reviewDecision.id}/submissions`),
        ]);
        if (mounted) {
          setReviewEvidence(evidenceRes.data?.data?.evidence ?? []);
          setReviewSubmissions(submissionsRes.data?.data?.submissions ?? []);
        }
      } catch (e) {
        console.warn('Failed to fetch review data:', e);
      }
    };
    fetchReviewData();
    return () => { mounted = false; };
  }, [reviewDecision?.id]);

  const runAction = async (url: string, body?: Record<string, unknown>) => {
    const res = await api.post(url, body ?? {});
    return res.data?.data;
  };

  const handleOverride = async () => {
    if (!override) return;
    try {
      await runAction(`/admin/matches/${override.id}/override-winner`, { winnerId });
      toast.success('Winner updated');
      qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setOverride(null);
      setWinnerId('');
    }
  };

  const handleRefund = async () => {
    if (!confirmRefund) return;
    try {
      await runAction(`/admin/matches/${confirmRefund.id}/refund-players`);
      toast.success('Players refunded');
      qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirmRefund(null);
    }
  };

  const handleReviewDecision = async () => {
    if (!reviewDecision) return;
    try {
      await runAction(`/admin/matches/${reviewDecision.id}/review-decision`, { decision: selectedDecision, notes: decisionNotes });
      toast.success('Review decision recorded');
      setReviewDecision(null);
      setSelectedDecision('PLAYER_A_WON');
      setDecisionNotes('');
      qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
      qc.invalidateQueries({ queryKey: ['admin', 'review-queue'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    }
  };

  const handleFairPlayFlag = async () => {
    if (!fairPlayMatch || !fairPlayUserId || !fairPlayType) return;
    try {
      await runAction(`/admin/matches/${fairPlayMatch.id}/fair-play-flag`, { userId: fairPlayUserId, type: fairPlayType, reason: fairPlayReason });
      toast.success('Fair play violation flagged');
      setFairPlayMatch(null);
      setFairPlayUserId('');
      setFairPlayType('SUSPICIOUS_EVIDENCE');
      setFairPlayReason('');
      qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Matches"
        subtitle={`${data?.total ?? 0} matches`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search title…"
              className="input !w-52"
            />
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESULT_PENDING">Result Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <select value={gameMode} onChange={(e) => { setGameMode(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All Modes</option>
              <option value="1v1">1v1</option>
              <option value="2v2">2v2</option>
              <option value="3v3">3v3</option>
              <option value="Tournament">Tournament</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading matches…" />
      ) : isError ? (
        <div className="rounded-xl border border-danger-500/30 bg-danger-500/10 p-6 text-center">
          <p className="text-danger-400 font-medium">Failed to load matches</p>
          <p className="text-sm text-slate-400 mt-2">{(error as Error)?.message ?? 'Unknown error'}</p>
          <button onClick={() => window.location.reload()} className="btn-secondary mt-4">Retry</button>
        </div>
      ) : !items.length ? (
        <EmptyState icon="🎮" title="No matches" message="There are no matches to display." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Match</th>
                  <th className="table-th">Creator</th>
                  <th className="table-th">Mode / Platform</th>
                  <th className="table-th">Entry Fee</th>
                  <th className="table-th">Prize Pool</th>
                  <th className="table-th">Players</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Winner</th>
                  <th className="table-th">Created</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr key={m.id} className="table-tr">
                    <td className="table-td">
                      <p className="font-semibold text-white">{m.title}</p>
                      <p className="text-xs text-slate-500">#{m.id.slice(0, 8)}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={m.creator?.avatarUrl} name={m.creator?.username} size={28} />
                        <span className="text-sm">{m.creator?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">
                      <span className="mr-1 rounded bg-navy-800 px-1.5 py-0.5 text-xs text-royal-400">{m.gameMode}</span>
                      <span className="text-xs text-slate-400">{m.platform}</span>
                    </td>
                    <td className="table-td">{formatKES(m.entryFee)}</td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(m.prizePool)}</td>
                    <td className="table-td">{m.playerCount} / {m.maxPlayers}</td>
                    <td className="table-td"><Badge status={m.status} /></td>
                    <td className="table-td">
                      {m.winner ? <span className="text-success-400">🏆 {m.winner.username}</span> : <span className="text-slate-500">—</span>}
                    </td>
                    <td className="table-td text-xs text-slate-400">{timeAgo(m.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(m)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        {(m.status === 'IN_PROGRESS' || m.status === 'COMPLETED') && (
                          <button onClick={() => setOverride(m)} title="Override winner" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">🏆</button>
                        )}
                        {(m.status === 'RESULT_PENDING' || m.status === 'UNDER_REVIEW' || m.status === 'DISPUTED') && (
                          <button onClick={() => setReviewDecision(m)} title="Review match" className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-2 py-1 text-xs hover:bg-gold-500/20">⚖️</button>
                        )}
                        <button onClick={() => setConfirmRefund(m)} title="Refund players" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">💰</button>
                        <button onClick={() => setFairPlayMatch(m)} title="Flag fair play" className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-xs hover:bg-orange-500/20">⚠️</button>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title} subtitle="Match details" size="xl">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Entry Fee</p>
                <p className="font-bold text-white">{formatKES(selected.entryFee)}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Prize Pool</p>
                <p className="font-bold text-gold-400">{formatKES(selected.prizePool)}</p>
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

            {(selected.startedAt || selected.countdownStartedAt || selected.expiresAt || selected.resultSubmissionStartedAt || selected.resultSubmissionEndsAt) && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {selected.startedAt && (
                  <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                    <p className="text-xs text-slate-500">Started At</p>
                    <p className="text-sm text-white">{formatDate(selected.startedAt)}</p>
                  </div>
                )}
                {selected.expiresAt && (
                  <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                    <p className="text-xs text-slate-500">Match Ends</p>
                    <p className="text-sm text-white">{formatDate(selected.expiresAt)}</p>
                  </div>
                )}
                {selected.resultSubmissionEndsAt && (
                  <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                    <p className="text-xs text-slate-500">Evidence Deadline</p>
                    <p className="text-sm text-white">{formatDate(selected.resultSubmissionEndsAt)}</p>
                  </div>
                )}
              </div>
            )}

            <div>
              <h4 className="mb-2 text-sm font-bold text-white">Players ({selected.players.length})</h4>
              <div className="space-y-2">
                {selected.players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-800/50 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar src={p.user?.avatarUrl} name={p.user?.username} size={28} />
                      <span className="text-sm font-medium text-white">{p.user?.username ?? '—'}</span>
                      {selected.creator?.id === p.userId && <Badge tone="blue">Creator</Badge>}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      {p.score !== null && p.score !== undefined && <span>Score: {p.score}</span>}
                      {p.result && <Badge status={p.result} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selected.evidence && selected.evidence.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Evidence ({selected.evidence.length})</h4>
                <div className="space-y-2">
                  {selected.evidence.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-800/50 px-4 py-2.5">
                      <div>
                        <p className="text-sm text-white">{ev.user?.username ?? 'Player'}</p>
                        <p className="text-xs text-slate-500">{ev.type} · {formatDate(ev.createdAt)}</p>
                      </div>
                      <a href={ev.url} target="_blank" rel="noreferrer" className="text-xs text-royal-400 hover:underline">View</a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selected.resultSubmissions && selected.resultSubmissions.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Result Submissions ({selected.resultSubmissions.length})</h4>
                <div className="space-y-2">
                  {selected.resultSubmissions.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-800/50 px-4 py-2.5">
                      <div>
                        <p className="text-sm text-white">{sub.user?.username ?? 'Player'}</p>
                        <p className="text-xs text-slate-500">Submitted {formatDate(sub.submittedAt)}</p>
                      </div>
                      <Badge status={sub.result}>{sub.result}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="mb-2 text-sm font-bold text-white">AI Reviews ({selected.aiReviews.length})</h4>
              {selected.aiReviews.length ? (
                <div className="space-y-2">
                  {selected.aiReviews.map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-xl border border-navy-700 bg-navy-800/50 px-4 py-2.5 text-sm">
                      <Badge status={r.status} />
                      <span className="text-slate-400">Confidence {(r.confidence * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No AI reviews for this match.</p>
              )}
            </div>

            <p className="text-xs text-slate-500">
              Created {formatDate(selected.createdAt)}
              {selected.startedAt ? ` · Started ${formatDate(selected.startedAt)}` : ''}
              {selected.completedAt ? ` · Completed ${formatDate(selected.completedAt)}` : ''}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!override}
        onClose={() => { setOverride(null); setWinnerId(''); }}
        title="Override Winner"
        subtitle={override?.title}
        size="sm"
        footer={
          <>
            <button onClick={() => { setOverride(null); setWinnerId(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleOverride} className="btn-primary" disabled={!winnerId}>Override</button>
          </>
        }
      >
        <label className="label">Select winner</label>
        <select className="input" value={winnerId} onChange={(e) => setWinnerId(e.target.value)}>
          <option value="">— Choose player —</option>
          {override?.players.map((p) => (
            <option key={p.userId} value={p.userId}>{p.user?.username ?? p.userId}</option>
          ))}
        </select>
      </Modal>

      <ConfirmDialog
        open={!!confirmRefund}
        onClose={() => setConfirmRefund(null)}
        onConfirm={handleRefund}
        title="Refund all players?"
        message={`Refund entry fees to all ${confirmRefund?.playerCount ?? 0} players in this match and mark it cancelled?`}
        confirmLabel="Refund & Cancel"
      />

      <Modal
        open={!!reviewDecision}
        onClose={() => { setReviewDecision(null); setSelectedDecision('PLAYER_A_WON'); setDecisionNotes(''); }}
        title="Match Review"
        subtitle={reviewDecision?.title}
        size="xl"
        footer={
          <>
            <button onClick={() => { setReviewDecision(null); setSelectedDecision('PLAYER_A_WON'); setDecisionNotes(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleReviewDecision} className="btn-primary">Confirm Result</button>
          </>
        }
      >
        {reviewDecision && (
          <div className="space-y-4">
            {/* Match Info */}
            <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Match ID</p>
                  <p className="font-mono text-sm text-white">#{reviewDecision.id.slice(0, 8)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Stake</p>
                  <p className="font-bold text-white">{formatKES(reviewDecision.entryFee)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Prize Pool</p>
                  <p className="font-bold text-gold-400">{formatKES(reviewDecision.prizePool)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge status={reviewDecision.status} />
                </div>
              </div>
            </div>

            {/* Side-by-Side Evidence Comparison */}
            <div>
              <h4 className="mb-3 text-sm font-bold text-white">Evidence Comparison</h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Player A (Creator) */}
                <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Avatar src={reviewDecision.creator?.avatarUrl} name={reviewDecision.creator?.username} size={32} />
                    <div>
                      <p className="font-medium text-white">{reviewDecision.creator?.username ?? 'Player A'}</p>
                      <p className="text-xs text-slate-500">Creator</p>
                    </div>
                  </div>
                  {reviewEvidence.filter(e => e.userId === reviewDecision.creator?.id).length > 0 ? (
                    <div className="space-y-2">
                      {reviewEvidence.filter(e => e.userId === reviewDecision.creator?.id).map((ev) => (
                        <div key={ev.id} className="rounded-lg border border-navy-600 overflow-hidden">
                          <img src={ev.url} alt="Evidence" className="w-full h-40 object-cover" />
                          <div className="p-2 bg-navy-900">
                            <p className="text-xs text-slate-400">{ev.type} · {formatDate(ev.createdAt)}</p>
                            <a href={ev.url} target="_blank" rel="noreferrer" className="text-xs text-royal-400 hover:underline">View Full Image</a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-navy-600 p-6 text-center">
                      <p className="text-sm text-slate-500">No evidence submitted</p>
                    </div>
                  )}
                </div>

                {/* Player B (Opponent) */}
                <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Avatar src={reviewDecision.players.find(p => p.userId !== reviewDecision.creator?.id)?.user?.avatarUrl} name={reviewDecision.players.find(p => p.userId !== reviewDecision.creator?.id)?.user?.username} size={32} />
                    <div>
                      <p className="font-medium text-white">{reviewDecision.players.find(p => p.userId !== reviewDecision.creator?.id)?.user?.username ?? 'Player B'}</p>
                      <p className="text-xs text-slate-500">Opponent</p>
                    </div>
                  </div>
                  {reviewEvidence.filter(e => e.userId !== reviewDecision.creator?.id).length > 0 ? (
                    <div className="space-y-2">
                      {reviewEvidence.filter(e => e.userId !== reviewDecision.creator?.id).map((ev) => (
                        <div key={ev.id} className="rounded-lg border border-navy-600 overflow-hidden">
                          <img src={ev.url} alt="Evidence" className="w-full h-40 object-cover" />
                          <div className="p-2 bg-navy-900">
                            <p className="text-xs text-slate-400">{ev.type} · {formatDate(ev.createdAt)}</p>
                            <a href={ev.url} target="_blank" rel="noreferrer" className="text-xs text-royal-400 hover:underline">View Full Image</a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-navy-600 p-6 text-center">
                      <p className="text-sm text-slate-500">No evidence submitted</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Result Submissions */}
            {reviewSubmissions.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-white">Result Submissions</h4>
                <div className="space-y-2">
                  {reviewSubmissions.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/50 px-3 py-2">
                      <span className="text-sm text-white">{sub.user?.username ?? 'Player'}</span>
                      <Badge status={sub.result}>{sub.result}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Decision Form */}
            <div className="rounded-xl border border-gold-500/30 bg-gold-500/5 p-4">
              <h4 className="mb-3 text-sm font-bold text-white">Declare Result</h4>
              <div className="space-y-3">
                <div>
                  <label className="label">Who won?</label>
                  <select className="input" value={selectedDecision} onChange={(e) => setSelectedDecision(e.target.value)}>
                    <option value="PLAYER_A_WON">{reviewDecision.creator?.username ?? 'Player A'} Wins</option>
                    <option value="PLAYER_B_WON">{reviewDecision.players.find(p => p.userId !== reviewDecision.creator?.id)?.user?.username ?? 'Player B'} Wins</option>
                    <option value="DRAW">Draw</option>
                    <option value="VOID">Void / Refund Both</option>
                    <option value="DISPUTED">Escalate / Request More Evidence</option>
                  </select>
                </div>
                <div>
                  <label className="label">Review Notes (optional)</label>
                  <textarea className="input" rows={2} value={decisionNotes} onChange={(e) => setDecisionNotes(e.target.value)} placeholder="Document your reasoning..." />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!fairPlayMatch}
        onClose={() => { setFairPlayMatch(null); setFairPlayUserId(''); setFairPlayType('SUSPICIOUS_EVIDENCE'); setFairPlayReason(''); }}
        title="Flag Fair Play Violation"
        subtitle={fairPlayMatch?.title}
        size="md"
        footer={
          <>
            <button onClick={() => { setFairPlayMatch(null); setFairPlayUserId(''); setFairPlayType('SUSPICIOUS_EVIDENCE'); setFairPlayReason(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleFairPlayFlag} className="btn-primary" disabled={!fairPlayUserId || !fairPlayType}>Flag Violation</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label">Player</label>
            <select className="input" value={fairPlayUserId} onChange={(e) => setFairPlayUserId(e.target.value)}>
              <option value="">— Select player —</option>
              {fairPlayMatch?.players.map((p) => (
                <option key={p.userId} value={p.userId}>{p.user?.username ?? p.userId}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Violation Type</label>
            <select className="input" value={fairPlayType} onChange={(e) => setFairPlayType(e.target.value)}>
              <option value="SUSPICIOUS_EVIDENCE">Suspicious Evidence</option>
              <option value="FABRICATED_RESULT">Fabricated Result</option>
              <option value="FALSE_RESULT">False Result</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Reason</label>
            <textarea className="input" rows={3} value={fairPlayReason} onChange={(e) => setFairPlayReason(e.target.value)} placeholder="Describe the violation..." />
          </div>
        </div>
      </Modal>
    </div>
  );
}

