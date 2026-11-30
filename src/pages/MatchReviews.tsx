import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '@/hooks/useAdminApi';
import { Badge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import { formatKES, timeAgo } from '@/lib/format';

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

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Matches' },
  { value: 'RESULT_PENDING', label: 'Awaiting Evidence' },
  { value: 'UNDER_REVIEW', label: 'Ready for Review' },
  { value: 'DISPUTED', label: 'Disputed' },
];

export default function MatchReviewsPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const { data, isLoading, error, isError, refetch } = useFetch<ReviewQueueResponse>(
    ['admin', 'review-queue', statusFilter, debouncedSearch],
    `/admin/matches/review-queue?status=${statusFilter}&search=${encodeURIComponent(debouncedSearch)}`
  );

  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Top header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">MATCH REVIEWS</h1>
          <p className="mt-1 text-sm text-slate-400">
            {data?.total ?? 0} matches awaiting review
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setTimeout(() => setDebouncedSearch(e.target.value), 300);
            }}
            placeholder="Search by match ID or player…"
            className="input !w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input !w-44"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATUS_FILTERS.slice(1).map((f) => {
          const count = f.value === 'ALL' ? items.length : items.filter(i => i.status === f.value).length;
          return (
            <div key={f.value} className="rounded-xl border border-navy-700 bg-navy-800/50 p-4 text-center">
              <p className="text-xs uppercase text-slate-500">{f.label}</p>
              <p className="text-2xl font-bold text-white">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Queue table */}
      {isLoading ? (
        <Loader label="Loading review queue…" />
      ) : isError ? (
        <div className="rounded-xl border border-danger-500/30 bg-danger-500/10 p-6 text-center">
          <p className="text-danger-400 font-medium">Failed to load review queue</p>
          <p className="text-sm text-slate-400 mt-2">{(error as Error)?.message ?? 'Unknown error'}</p>
          <button onClick={() => refetch()} className="btn-secondary mt-4">Retry</button>
        </div>
      ) : !items.length ? (
        <EmptyState
          icon="✅"
          title="All caught up"
          message="No matches awaiting review."
        />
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
                <th className="table-th">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id} className="table-tr">
                  <td className="table-td">
                    <p className="font-semibold text-white">{m.title}</p>
                    <p className="text-xs text-slate-500 font-mono">#{m.id.slice(0, 8)}</p>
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
                      {m.evidenceCount >= 2 && '✓ '}
                      {m.evidenceCount === 1 && '⚠ '}
                      {m.evidenceCount === 0 && '✕ '}
                      {m.evidenceCount} / 2 submitted
                    </span>
                  </td>
                  <td className="table-td"><Badge status={m.status} /></td>
                  <td className="table-td text-xs text-slate-500">{timeAgo(m.createdAt)}</td>
                  <td className="table-td">
                    <button
                      onClick={() => navigate(`/match-reviews/${m.id}`)}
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
    </div>
  );
}
