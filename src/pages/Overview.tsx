import { useState } from 'react';
import { useFetch } from '@/hooks/useAdminApi';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import { formatKES, formatNumber } from '@/lib/format';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface OverviewData {
  range: string;
  totals: {
    totalUsers: number;
    onlineUsers: number;
    verifiedUsers: number;
    activeChallenges: number;
    liveMatches: number;
    runningTournaments: number;
    completedTournaments: number;
    pendingAiReviews: number;
    openDisputes: number;
    walletBalanceHeld: number;
    periodDeposits: number;
    periodWithdrawals: number;
    periodRevenue: number;
    platformEarnings: number;
    pendingWithdrawals: number;
    fraudFlags: number;
  };
  charts: {
    dailyUsers: Array<{ date: string; label: string; value: number }>;
    revenue: Array<{ date: string; label: string; value: number }>;
    matchesPlayed: Array<{ date: string; label: string; value: number }>;
    tournamentGrowth: Array<{ date: string; label: string; value: number }>;
    deposits: Array<{ date: string; label: string; value: number }>;
    withdrawals: Array<{ date: string; label: string; value: number }>;
  };
}

const chartTooltipStyle = {
  contentStyle: {
    background: '#0F1A3A',
    border: '1px solid #16224D',
    borderRadius: 12,
    color: '#E2E8F0',
  },
  labelStyle: { color: '#94A3B8' },
};

const RANGES = [
  { key: '7d', label: '7D' },
  { key: '14d', label: '14D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
];

export default function OverviewPage() {
  const [range, setRange] = useState('14d');
  const { data, isLoading } = useFetch<OverviewData>(['admin', 'overview', range], `/admin/overview?range=${range}`);

  if (isLoading) return <Loader label="Loading analytics…" />;
  if (!data) return <EmptyState icon="📊" title="No analytics yet" />;

  const t = data.totals;
  const ch = data.charts;

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle="Real-time platform analytics and performance"
        actions={
          <div className="flex rounded-xl border border-navy-700 bg-navy-900/50 p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  range === r.key ? 'bg-royal-500 text-white shadow-glow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Analytics cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total Users" value={formatNumber(t.totalUsers)} icon="👥" accent="from-royal-500 to-navy-600" />
        <StatCard label="Online Users" value={formatNumber(t.onlineUsers)} icon="🟢" accent="from-success-500 to-navy-600" />
        <StatCard label="Verified Users" value={formatNumber(t.verifiedUsers)} icon="✅" accent="from-gold-500 to-orange-600" />
        <StatCard label="Active Challenges" value={formatNumber(t.activeChallenges)} icon="⚔️" accent="from-purple-500 to-navy-600" />
        <StatCard label="Live Matches" value={formatNumber(t.liveMatches)} icon="🎮" accent="from-royal-500 to-navy-600" />
        <StatCard label="Running Tournaments" value={formatNumber(t.runningTournaments)} icon="🏆" accent="from-gold-500 to-orange-600" />
        <StatCard label="Completed Tournaments" value={formatNumber(t.completedTournaments)} icon="🏁" accent="from-success-500 to-navy-600" />
        <StatCard label="Pending AI Reviews" value={formatNumber(t.pendingAiReviews)} icon="🤖" accent="from-purple-500 to-navy-600" />
        <StatCard label="Open Disputes" value={formatNumber(t.openDisputes)} icon="⚖️" accent="from-danger-500 to-navy-600" />
        <StatCard label="Fraud Flags" value={formatNumber(t.fraudFlags)} icon="🛡️" accent="from-danger-500 to-navy-600" />
        <StatCard label="Wallet Balance Held" value={formatKES(t.walletBalanceHeld)} icon="👛" accent="from-gold-500 to-orange-600" />
        <StatCard label={`Period Deposits`} value={formatKES(t.periodDeposits)} icon="📥" accent="from-success-500 to-navy-600" />
        <StatCard label={`Period Withdrawals`} value={formatKES(t.periodWithdrawals)} icon="📤" accent="from-danger-500 to-navy-600" />
        <StatCard label={`Period Revenue`} value={formatKES(t.periodRevenue)} icon="💰" accent="from-royal-500 to-navy-600" />
        <StatCard label="Platform Earnings" value={formatKES(t.platformEarnings)} icon="📈" accent="from-gold-500 to-orange-600" />
        <StatCard label="Pending Withdrawals" value={formatKES(t.pendingWithdrawals)} icon="⏳" accent="from-orange-500 to-navy-600" />
      </div>

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Daily Users</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={ch.dailyUsers}>
              <defs>
                <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#16224D" />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip {...chartTooltipStyle} />
              <Area type="monotone" dataKey="value" name="Users" stroke="#2563EB" fill="url(#gUsers)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Revenue</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={ch.revenue}>
              <defs>
                <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F5C400" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#F5C400" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#16224D" />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip {...chartTooltipStyle} />
              <Area type="monotone" dataKey="value" name="Revenue (KES)" stroke="#F5C400" fill="url(#gRev)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Matches Played</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ch.matchesPlayed}>
              <CartesianGrid strokeDasharray="3 3" stroke="#16224D" />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip {...chartTooltipStyle} />
              <Bar dataKey="value" name="Matches" fill="#22C55E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Tournament Growth</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={ch.tournamentGrowth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#16224D" />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip {...chartTooltipStyle} />
              <Line type="monotone" dataKey="value" name="Tournaments" stroke="#A855F7" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Deposits vs Withdrawals</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ch.deposits.map((d, i) => ({ ...d, withdrawals: ch.withdrawals[i]?.value || 0 }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#16224D" />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
              <Tooltip {...chartTooltipStyle} />
              <Legend wrapperStyle={{ color: '#94A3B8' }} />
              <Bar dataKey="value" name="Deposits" fill="#22C55E" radius={[6, 6, 0, 0]} />
              <Bar dataKey="withdrawals" name="Withdrawals" fill="#EF4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
