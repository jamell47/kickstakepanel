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
import Modal from '@/components/ui/Modal';
import { formatKES, formatDate, timeAgo } from '@/lib/format';

interface ReviewMatch {
  id: string;
  title: string;
  status: string;
  entryFee: number;
  prizePool: number;
  creator: { id: string; username: string; avatarUrl: string | null } | null;
  opponent: { id: string; username: string; avatarUrl: string | null } | null;
  evidenceCount: number;
  submissionCount: number;
  resultSubmissionEndsAt: string | null;
  createdAt: string;
}

interface ReviewQueueResponse {
  items: ReviewMatch[];
  total: number;
}

interface Evidence {
  id: string;
  userId: string;
  type: string;
  url: string;
  createdAt: string;
  user?: { username: string } | null;
}

interface Submission {
  id: string;
  userId: string;
  result: string;
  submittedAt: string;
  user?: { username: string } | null;
}

export default function MatchReviewsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reviewMatch, setReviewMatch] = useState<ReviewMatch | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<string>('PLAYER_A_WON');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const { data, isLoading, error, isError, refetch } = useFetch<ReviewQueueResponse>(
    ['admin', 'review-queue', statusFilter],
    `/admin/matches/review-queue?status=${statusFilter}`
  );

  const fetchReviewData = async (matchId: string) => {
    setLoadingData(true);
    try {
      const [evidenceRes, submissionsRes] = await Promise.all([
        api.get(`/admin/matches/${matchId}/evidence`),
        api.get(`/admin/matches/${matchId}/submissions`),
      ]);
      setEvidence(evidenceRes.data?.data?.evidence ?? []);
      setSubmissions(submissionsRes.data?.data?.submissions ?? []);
    } catch (e) {
      console.warn('Failed to fetch review data:', e);
      setEvidence([]);
      setSubmissions([]);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (reviewMatch) {
      fetchReviewData(reviewMatch.id);
      setSelectedDecision('PLAYER_A_WON');
      setDecisionNotes('');
    } else {
      setEvidence([]);
      setSubmissions([]);
    }
  }, [reviewMatch?.id]);

  const handleReviewDecision = async () => {
    if (!reviewMatch) return;
    try {
      await api.post(`/admin/matches/${reviewMatch.id}/review-decision`, {
        decision: selectedDecision,
        notes: decisionNotes,
      });
      toast.success('Review decision recorded');
      setReviewMatch(null);
      setSelectedDecision('PLAYER_A_WON');
      setDecisionNotes('');
      qc.invalidateQueries({ queryKey: ['admin', 'review-queue'] });
      refetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Action failed');
    }
  };

  const items = data?.items ?? [];
  const pendingCount = items.filter(i => i.status === 'RESULT_PENDING').length;
  const underReviewCount = items.filter(i => i.status === 'UNDER_REVIEW').length;
  const disputedCount = items.filter(i => i.status === 'DISPUTED').length;

  return (
    <div>
      <PageHeader
        title="Match Reviews"
        subtitle={`${data?.total ?? 0} matches awaiting review`}
        actions={
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input !w-40"
            >
              <option value="ALL">All Statuses</option>
              <option value="RESULT_PENDING">Result Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="DISPUTED">Disputed</option>
            </select>
          </div>
        }
      />

      {/* Stats */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
          <p className="text-xs text-slate-500">Result Pending</p>
          <p className="text-2xl font-bold text-gold-400">{pendingCount}</p>
        </div>
        <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
          <p className="text-xs text-slate-500">Under Review</p>
          <p className="text-2xl font-bold text-royal-400">{underReviewCount}</p>
        </div>
        <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
          <p className="text-xs text-slate-500">Disputed</p>
          <p className="text-2xl font-bold text-danger-400">{disputedCount}</p>
        </div>
      </div>

      {isLoading ? (
        <Loader label="Loading review queue…" />
      ) : isError ? (
        <div className="rounded-xl border border-danger-500/30 bg-danger-500/10 p-6 text-center">
          <p className="text-danger-400 font-medium">Failed to load review queue</p>
          <p className="text-sm text-slate-400 mt-2">{(error as Error)?.message ?? 'Unknown error'}</p>
          <button onClick={() => refetch()} className="btn-secondary mt-4">Retry</button>
        </div>
      ) : !items.length ? (
        <EmptyState icon="✅" title="All caught up" message="No matches awaiting review." />
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="table-base">
            <thead>
              <tr>
                <th className="table-th">Match</th>
                <th className="table-th">Players</th>
                <th className="table-th">Stake</th>
                <th className="table-th">Evidence</th>
                <th className="table-th">Status</th>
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
                      <Avatar src={m.creator?.avatarUrl} name={m.creator?.username} size={24} />
                      <span className="text-sm text-white">{m.creator?.username ?? '—'}</span>
                      <span className="text-xs text-slate-500">vs</span>
                      <Avatar src={m.opponent?.avatarUrl} name={m.opponent?.username} size={24} />
                      <span className="text-sm text-white">{m.opponent?.username ?? '—'}</span>
                    </div>
                  </td>
                  <td className="table-td font-semibold text-gold-400">{formatKES(m.entryFee)}</td>
                  <td className="table-td">
                    <span className={`text-sm ${m.evidenceCount >= 2 ? 'text-success-400' : m.evidenceCount === 1 ? 'text-gold-400' : 'text-slate-500'}`}>
                      {m.evidenceCount} / 2 submitted
                    </span>
                  </td>
                  <td className="table-td"><Badge status={m.status} /></td>
                  <td className="table-td text-xs text-slate-400">{timeAgo(m.createdAt)}</td>
                  <td className="table-td">
                    <button
                      onClick={() => setReviewMatch(m)}
                      className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-xs font-medium text-gold-400 hover:bg-gold-500/20"
                    >
                      Review Match
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Modal */}
      <Modal
        open={!!reviewMatch}
        onClose={() => { setReviewMatch(null); setSelectedDecision('PLAYER_A_WON'); setDecisionNotes(''); }}
        title="Match Review"
        subtitle={reviewMatch?.title}
        size="xl"
        footer={
          <>
            <button onClick={() => { setReviewMatch(null); setSelectedDecision('PLAYER_A_WON'); setDecisionNotes(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleReviewDecision} className="btn-primary" disabled={loadingData}>Confirm Result</button>
          </>
        }
      >
        {reviewMatch && (
          <div className="space-y-4">
            {/* Match Info */}
            <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Match ID</p>
                  <p className="font-mono text-sm text-white">#{reviewMatch.id.slice(0, 8)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Stake</p>
                  <p className="font-bold text-white">{formatKES(reviewMatch.entryFee)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Prize Pool</p>
                  <p className="font-bold text-gold-400">{formatKES(reviewMatch.prizePool)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge status={reviewMatch.status} />
                </div>
              </div>
            </div>

            {loadingData ? (
              <div className="flex justify-center py-8">
                <Loader label="Loading evidence…" />
              </div>
            ) : (
              <>
                {/* Side-by-Side Evidence Comparison */}
                <div>
                  <h4 className="mb-3 text-sm font-bold text-white">Evidence Comparison</h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Player A (Creator) */}
                    <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <Avatar src={reviewMatch.creator?.avatarUrl} name={reviewMatch.creator?.username} size={32} />
                        <div>
                          <p className="font-medium text-white">{reviewMatch.creator?.username ?? 'Player A'}</p>
                          <p className="text-xs text-slate-500">Creator</p>
                        </div>
                      </div>
                      {evidence.filter(e => e.userId === reviewMatch.creator?.id).length > 0 ? (
                        <div className="space-y-2">
                          {evidence.filter(e => e.userId === reviewMatch.creator?.id).map((ev) => (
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
                        <Avatar src={reviewMatch.opponent?.avatarUrl} name={reviewMatch.opponent?.username} size={32} />
                        <div>
                          <p className="font-medium text-white">{reviewMatch.opponent?.username ?? 'Player B'}</p>
                          <p className="text-xs text-slate-500">Opponent</p>
                        </div>
                      </div>
                      {evidence.filter(e => e.userId === reviewMatch.opponent?.id).length > 0 ? (
                        <div className="space-y-2">
                          {evidence.filter(e => e.userId === reviewMatch.opponent?.id).map((ev) => (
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
                {submissions.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-bold text-white">Result Submissions</h4>
                    <div className="space-y-2">
                      {submissions.map((sub) => (
                        <div key={sub.id} className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/50 px-3 py-2">
                          <span className="text-sm text-white">{sub.user?.username ?? 'Player'}</span>
                          <Badge status={sub.result}>{sub.result}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Decision Form */}
            <div className="rounded-xl border border-gold-500/30 bg-gold-500/5 p-4">
              <h4 className="mb-3 text-sm font-bold text-white">Declare Result</h4>
              <div className="space-y-3">
                <div>
                  <label className="label">Who won?</label>
                  <select className="input" value={selectedDecision} onChange={(e) => setSelectedDecision(e.target.value)}>
                    <option value="PLAYER_A_WON">{reviewMatch.creator?.username ?? 'Player A'} Wins</option>
                    <option value="PLAYER_B_WON">{reviewMatch.opponent?.username ?? 'Player B'} Wins</option>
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
    </div>
  );
}
