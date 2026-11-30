import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useFetch } from '@/hooks/useAdminApi';
import { api, ApiResponse } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Badge, Dot } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { formatKES, formatDate } from '@/lib/format';

interface UserRef {
  id: string;
  username: string;
  avatarUrl: string | null;
  balance?: number;
  heldBalance?: number;
}

interface EvidenceItem {
  id: string;
  matchId: string;
  userId: string;
  type: string;
  url: string;
  mimeType?: string | null;
  createdAt: string;
  user?: UserRef | null;
}

interface ResultSubmission {
  id: string;
  matchId: string;
  userId: string;
  result: string;
  submittedAt: string;
  user?: UserRef | null;
}

interface MatchReview {
  id: string;
  matchId: string;
  reviewerId: string;
  decision: string;
  notes: string | null;
  playerAEvidenceStatus: string | null;
  playerBEvidenceStatus: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer?: UserRef | null;
}

interface MatchSettlement {
  id: string;
  matchId: string;
  winnerId: string;
  loserId: string;
  amount: number;
  transferredAt: string;
  winner?: UserRef | null;
  loser?: UserRef | null;
}

interface MatchTimelineEntry {
  id: string;
  matchId: string;
  action: string;
  details: string | null;
  actorId: string | null;
  actor?: { id: string; username: string } | null;
  createdAt: string;
}

interface MatchDetail {
  id: string;
  title: string;
  gameMode: string;
  platform: string;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  status: string;
  creator: UserRef | null;
  opponent: UserRef | null;
  winner: UserRef | null;
  winnerId: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  countdownStartedAt: string | null;
  expiresAt: string | null;
  resultSubmissionStartedAt: string | null;
  resultSubmissionEndsAt: string | null;
  playerCount: number;
  players: Array<{ id: string; userId: string; result: string | null; joinedAt: string; user: UserRef | null }>;
  evidence: EvidenceItem[];
  resultSubmissions: ResultSubmission[];
  reviews: MatchReview[];
  settlements: MatchSettlement | null;
  timelines: MatchTimelineEntry[];
}

const DECISION_OPTIONS = [
  { value: 'PLAYER_A_WON', label: 'Player A Won' },
  { value: 'PLAYER_B_WON', label: 'Player B Won' },
  { value: 'DRAW', label: 'Draw' },
  { value: 'VOID', label: 'Void — Refund Both' },
  { value: 'DISPUTED', label: 'Escalate — Request More Evidence' },
];

export default function MatchReviewPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [selectedDecision, setSelectedDecision] = useState('PLAYER_A_WON');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);

  const { data: matchDetail, isLoading, isError, error, refetch } = useFetch<MatchDetail>(
    ['admin', 'match', matchId ?? ''],
    matchId ? `/admin/matches/${matchId}` : '',
    !!matchId
  );

  const { data: timelineData } = useFetch<{ timeline: MatchTimelineEntry[] }>(
    ['admin', 'timeline', matchId ?? ''],
    matchId ? `/admin/matches/${matchId}/timeline` : '',
    !!matchId
  );

  if (!matchId) return null;

  if (isLoading) return <Loader label="Loading match details…" />;

  if (isError) {
    return (
      <div className="rounded-xl border border-danger-500/30 bg-danger-500/10 p-6 text-center">
        <p className="text-danger-400 font-medium">Unable to load match</p>
        <p className="text-sm text-slate-400 mt-2">{(error as Error)?.message ?? 'Unknown error'}</p>
        <button onClick={() => refetch()} className="btn-secondary mt-4">Retry</button>
      </div>
    );
  }

  if (!matchDetail) {
    return <EmptyState icon="🔍" title="Match not found" message="No match found for the given ID." />;
  }

  const match = matchDetail;
  const isCreatorWon = match.winnerId === match.creator?.id;
  const isOpponentWon = match.winnerId === match.opponent?.id;
  const hasSettlement = !!match.settlements;
  const canReview = ['RESULT_PENDING', 'UNDER_REVIEW', 'DISPUTED'].includes(match.status);
  const alreadyReviewed = match.reviews?.length > 0 || match.status === 'COMPLETED' || hasSettlement;
  const timelines = timelineData?.timeline ?? match.timelines ?? [];

  // Identify creator and opponent evidence
  const creatorEvidence = match.evidence.filter((e) => e.userId === match.creator?.id);
  const opponentEvidence = match.evidence.filter((e) => e.userId === match.opponent?.id);
  const playerAEvidence = match.creator ? creatorEvidence : opponentEvidence;
  const playerBEvidence = match.creator ? opponentEvidence : creatorEvidence;

  const playerAName = match.creator?.username ?? 'Player A';
  const playerBName = match.opponent?.username ?? 'Player B';

  const handleConfirm = async () => {
    if (!match || !canReview) return;
    setProcessing(true);
    try {
      await api.post<ApiResponse<{ matchId: string; decision: string }>>(
        `/admin/matches/${match.id}/review-decision`,
        { decision: selectedDecision, notes: decisionNotes }
      );
      toast.success('Review decision recorded and match settled');
      qc.invalidateQueries({ queryKey: ['admin', 'match', match.id] });
      qc.invalidateQueries({ queryKey: ['admin', 'review-queue'] });
      qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
      setConfirmOpen(false);
      setSelectedDecision('PLAYER_A_WON');
      setDecisionNotes('');
      refetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Action failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── TOP HEADER ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">KICKSTAKE MATCH REVIEW</h1>
          <p className="mt-1 text-sm text-slate-400">Review match evidence, verify the result, and settle the match.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-slate-500">#{match.id.slice(0, 8)}</span>
          <Badge status={match.status}>{match.status.replace(/_/g, ' ')}</Badge>
          {alreadyReviewed && (
            <Badge tone="green">Review Completed</Badge>
          )}
          <span className="text-xs text-slate-500">
            Last updated: {formatDate(match.updatedAt)}
          </span>
        </div>
      </div>

      {/* ── MATCH OVERVIEW CARD ── */}
      <div className="card">
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
          {/* Player A */}
          <div className="flex flex-1 flex-col items-center text-center">
            <Avatar src={match.creator?.avatarUrl} name={match.creator?.username} size={72} />
            <p className="mt-2 font-bold text-lg text-white">{playerAName}</p>
            <p className="text-xs text-slate-500">#{match.creator?.id?.slice(-6) ?? '—'}</p>
            {isCreatorWon && <Badge tone="green" className="mt-2">Winner</Badge>}
          </div>

          {/* Center VS */}
          <div className="flex flex-col items-center">
            <div className="relative flex items-center gap-3">
              <div className="text-center">
                <p className="text-xs uppercase text-slate-500">Stake</p>
                <p className="font-bold text-gold-400">{formatKES(match.entryFee)}</p>
              </div>
              <div className="flex items-center justify-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-800">
                  <span className="text-xl font-bold text-white">VS</span>
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs uppercase text-slate-500">Prize</p>
                <p className="font-bold text-success-400">{formatKES(match.prizePool)}</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-400">{match.gameMode} • {match.platform}</p>
            <Badge status={match.status} />
            {match.startedAt && (
              <p className="mt-2 text-xs text-slate-500">Started: {formatDate(match.startedAt)}</p>
            )}
            {match.completedAt && (
              <p className="text-xs text-slate-500">Completed: {formatDate(match.completedAt)}</p>
            )}
          </div>

          {/* Player B */}
          <div className="flex flex-1 flex-col items-center text-center">
            <Avatar src={match.opponent?.avatarUrl} name={match.opponent?.username} size={72} />
            <p className="mt-2 font-bold text-lg text-white">{playerBName}</p>
            <p className="text-xs text-slate-500">#{match.opponent?.id?.slice(-6) ?? '—'}</p>
            {isOpponentWon && <Badge tone="green" className="mt-2">Winner</Badge>}
          </div>
        </div>

        {/* Match details grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-navy-700 bg-navy-800/50 p-3 text-center">
            <p className="text-xs text-slate-500">Entry Fee</p>
            <p className="font-semibold text-white">{formatKES(match.entryFee)}</p>
          </div>
          <div className="rounded-lg border border-navy-700 bg-navy-800/50 p-3 text-center">
            <p className="text-xs text-slate-500">Prize Pool</p>
            <p className="font-semibold text-gold-400">{formatKES(match.prizePool)}</p>
          </div>
          <div className="rounded-lg border border-navy-700 bg-navy-800/50 p-3 text-center">
            <p className="text-xs text-slate-500">Created</p>
            <p className="font-semibold text-xs text-white">{formatDate(match.createdAt)}</p>
          </div>
          <div className="rounded-lg border border-navy-700 bg-navy-800/50 p-3 text-center">
            <p className="text-xs text-slate-500">Status</p>
            <Badge status={match.status} />
          </div>
        </div>
      </div>

      {/* ── EVIDENCE REVIEW SECTION ── */}
      <div>
        <h2 className="text-xl font-bold text-white">MATCH EVIDENCE</h2>
        <p className="mt-1 text-sm text-slate-400">
          Review screenshots submitted by both players before determining the official result.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Player A Evidence */}
        <EvidenceCard
          playerLabel="PLAYER A"
          playerName={playerAName}
          avatar={<Avatar src={match.creator?.avatarUrl} name={match.creator?.username} size={40} />}
          evidence={playerAEvidence}
          onZoom={setZoomSrc}
        />

        {/* Player B Evidence */}
        <EvidenceCard
          playerLabel="PLAYER B"
          playerName={playerBName}
          avatar={<Avatar src={match.opponent?.avatarUrl} name={match.opponent?.username} size={40} />}
          evidence={playerBEvidence}
          onZoom={setZoomSrc}
        />
      </div>

      {/* ── EVIDENCE COMPARISON ── */}
      {playerAEvidence.length > 0 && playerBEvidence.length > 0 && (
        <div className="card">
          <h3 className="mb-4 text-lg font-bold text-white">Evidence Comparison</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="text-center">
              <p className="mb-2 text-sm font-medium text-slate-400">{playerAName}'s Screenshot</p>
              <img
                src={playerAEvidence[0].url}
                alt="Player A evidence"
                className="w-full max-h-80 object-contain rounded-lg border border-navy-700 cursor-zoom-in hover:opacity-90 transition-opacity"
                onClick={() => setZoomSrc(playerAEvidence[0].url)}
              />
              <p className="mt-2 text-xs text-slate-500">
                {playerAEvidence[0].type} · Uploaded {formatDate(playerAEvidence[0].createdAt)}
              </p>
            </div>
            <div className="text-center">
              <p className="mb-2 text-sm font-medium text-slate-400">{playerBName}'s Screenshot</p>
              <img
                src={playerBEvidence[0].url}
                alt="Player B evidence"
                className="w-full max-h-80 object-contain rounded-lg border border-navy-700 cursor-zoom-in hover:opacity-90 transition-opacity"
                onClick={() => setZoomSrc(playerBEvidence[0].url)}
              />
              <p className="mt-2 text-xs text-slate-500">
                {playerBEvidence[0].type} · Uploaded {formatDate(playerBEvidence[0].createdAt)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── RESULT SUBMISSIONS ── */}
      {match.resultSubmissions?.length > 0 && (
        <div className="card">
          <h3 className="mb-4 text-lg font-bold text-white">Result Submissions</h3>
          <div className="space-y-2">
            {match.resultSubmissions.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/50 px-3 py-2">
                <span className="text-sm text-white">{sub.user?.username ?? 'Player'}</span>
                <Badge status={sub.result}>{sub.result}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── DECISION PANEL ── */}
      <div className={`card border-2 ${alreadyReviewed ? 'border-navy-600' : 'border-red-500/30'}`}>
        <h3 className="mb-2 text-lg font-bold text-white">FINAL MATCH DECISION</h3>
        <p className="text-sm text-slate-400">
          Select the verified winner. This action will settle the match and update the players' wallets.
        </p>

        {alreadyReviewed ? (
          <div className="mt-4 rounded-lg border border-success-500/30 bg-success-500/10 p-4 text-center">
            <p className="font-medium text-success-400">MATCH ALREADY SETTLED</p>
            {match.winner && (
              <p className="mt-1 text-sm text-slate-300">
                Winner: {match.winner.username}
              </p>
            )}
            {hasSettlement && match.settlements && (
              <p className="text-sm text-slate-300">
                Prize credited: {formatKES(match.settlements.amount)}
              </p>
            )}
          </div>
        ) : !canReview ? (
          <div className="mt-4 rounded-lg border border-navy-600 bg-navy-800/30 p-4 text-center">
            <p className="text-slate-400">This match is not in a reviewable state.</p>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <DecisionButton
                label="PLAYER A WON"
                sublabel={playerAName}
                prize={formatKES(match.prizePool)}
                selected={selectedDecision === 'PLAYER_A_WON'}
                onClick={() => setSelectedDecision('PLAYER_A_WON')}
              />
              <DecisionButton
                label="PLAYER B WON"
                sublabel={playerBName}
                prize={formatKES(match.prizePool)}
                selected={selectedDecision === 'PLAYER_B_WON'}
                onClick={() => setSelectedDecision('PLAYER_B_WON')}
              />
              <DecisionButton
                label="REJECT"
                sublabel="Request re-submission"
                prize={formatKES(match.entryFee)}
                selected={selectedDecision === 'DISPUTED'}
                onClick={() => setSelectedDecision('DISPUTED')}
                variant="reject"
              />
            </div>

            <div className="mt-4">
              <label className="label">Review Notes</label>
              <textarea
                className="input"
                rows={3}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                placeholder="Explain why this result was approved or rejected…"
              />
            </div>

            <div className="mt-4 flex justify-end gap-3 border-t border-navy-700 pt-4">
              <button
                onClick={() => navigate('/match-reviews')}
                className="btn-secondary"
              >
                Back to Queue
              </button>
              <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handleConfirm}
                title="Confirm Match Result"
                confirmLabel="Confirm Result"
                danger={false}
                loading={processing}
                message={
                  selectedDecision === 'PLAYER_A_WON' || selectedDecision === 'PLAYER_B_WON'
                    ? `Are you sure you want to declare ${selectedDecision === 'PLAYER_A_WON' ? playerAName : playerBName} the winner?`
                    : 'Are you sure you want to reject this evidence and request re-submission?'
                }
              />
              <button
                onClick={() => setConfirmOpen(true)}
                className="btn-red shadow-glow-red"
                disabled={processing}
              >
                {processing ? 'Processing…' : 'Confirm Decision'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── WALLET SETTLEMENT RESULT ── */}
      {hasSettlement && match.settlements && (
        <div className="card border border-success-500/30 bg-success-500/5">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-success-400">
            <Dot />
            <span>SETTLEMENT COMPLETED</span>
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-400">Winner</p>
              <p className="font-semibold text-white">
                {match.settlements.winner?.username ?? match.winner?.username ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Loser</p>
              <p className="font-semibold text-white">
                {match.settlements.loser?.username ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Prize Credited</p>
              <p className="font-semibold text-success-400">{formatKES(match.settlements.amount)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Transaction</p>
              <Badge tone="green">Completed</Badge>
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Settled at: {formatDate(match.settlements.transferredAt)}
          </div>
        </div>
      )}

      {/* ── REVIEW HISTORY / AUDIT TRAIL ── */}
      <div className="card">
        <h3 className="mb-4 text-lg font-bold text-white">MATCH TIMELINE</h3>
        {timelines.length > 0 ? (
          <div className="space-y-3">
            {timelines.map((entry) => (
              <div key={entry.id} className="flex gap-3">
                <div className="relative">
                  <div className="h-2 w-2 rounded-full bg-royal-500" />
                  {entry !== timelines[timelines.length - 1] && (
                    <div className="absolute top-2 w-px h-full -ml-0.5 bg-navy-700" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{entry.action}</p>
                  {entry.details && (
                    <p className="text-xs text-slate-500 mt-0.5">{entry.details}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">
                      {formatDate(entry.createdAt)}
                    </span>
                    {entry.actor && (
                      <span className="text-xs text-slate-500">
                        by {entry.actor.username}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="📋" title="No timeline events" message="No timeline events recorded for this match." />
        )}
      </div>

      {/* Full-screen image preview */}
      {zoomSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          onClick={() => setZoomSrc(null)}
        >
          <img
            src={zoomSrc}
            alt="Evidence full preview"
            className="max-w-[95vw] max-h-[95vh] object-contain"
          />
          <button
            onClick={() => setZoomSrc(null)}
            className="absolute top-4 right-4 text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

interface EvidenceCardProps {
  playerLabel: string;
  playerName: string;
  avatar: React.ReactNode;
  evidence: EvidenceItem[];
  onZoom: (src: string | null) => void;
}

function EvidenceCard({ playerLabel, playerName, avatar, evidence, onZoom }: EvidenceCardProps) {
  return (
    <div className={`rounded-xl border ${evidence.length > 0 ? 'border-green-500/30 bg-green-500/5' : 'border-navy-700 bg-navy-800/50'} p-4`}>
      <div className="mb-3 flex items-center gap-3">
        {avatar}
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">{playerLabel}</p>
          <p className="font-medium text-white">{playerName}</p>
        </div>
        {evidence.length > 0 && <Badge tone="green" className="ml-auto">Evidence submitted</Badge>}
      </div>

      {evidence.length > 0 ? (
        <div className="space-y-3">
          {evidence.map((ev) => (
            <div key={ev.id} className="space-y-2">
              <div className="rounded-lg border border-navy-700 overflow-hidden">
                <img
                  src={ev.url}
                  alt={ev.type}
                  className="w-full h-48 object-cover cursor-zoom-in hover:opacity-90 transition-opacity"
                  onClick={() => onZoom(ev.url)}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">{ev.type}</span>
                <span className="text-slate-500">{formatDate(ev.createdAt)}</span>
              </div>
              {ev.mimeType && <p className="text-xs text-slate-500">MIME: {ev.mimeType}</p>}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-navy-600 p-6 text-center">
          <p className="text-sm text-slate-500">Evidence not submitted</p>
        </div>
      )}
    </div>
  );
}

interface DecisionButtonProps {
  label: string;
  sublabel: string;
  prize: string;
  selected: boolean;
  onClick: () => void;
  variant?: 'winner' | 'reject';
}

function DecisionButton({ label, sublabel, prize, selected, onClick, variant = 'winner' }: DecisionButtonProps) {
  const base = "flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-4 text-center transition-all";
  if (variant === 'reject') {
    return (
      <button
        onClick={onClick}
        className={`${base} ${selected ? 'border-red-500 bg-red-500/10' : 'border-navy-600 bg-navy-800/30 hover:border-red-500/50'}`}
      >
        <span className="text-sm font-bold text-red-400">{label}</span>
        <span className="text-xs text-slate-500">{sublabel}</span>
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      className={`${base} ${selected ? 'border-gold-500 bg-gold-500/10 shadow-glow-gold' : 'border-navy-600 bg-navy-800/30 hover:border-gold-500/50'}`}
    >
      <span className="text-sm font-bold text-white">{label}</span>
      <span className="text-xs text-slate-400">{sublabel}</span>
      <span className="text-xs text-gold-400">Payout: {prize}</span>
    </button>
  );
}
