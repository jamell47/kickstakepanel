import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFetch } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import { formatKES, formatDate } from '@/lib/format';

interface Summary {
  walletBalanceHeld: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalBonuses: number;
  totalRefunds: number;
}

interface Transaction {
  id: string;
  userId: string;
  type: string;
  amount: number;
  status: string;
  description: string;
  reference: string | null;
  mpesaReceipt: string | null;
  createdAt: string;
  user: { id: string; username: string; avatarUrl: string | null } | null;
}

interface TxResponse {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function WalletPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [adjustModal, setAdjustModal] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ userId: '', amount: 0, type: 'ADJUSTMENT', description: '' });

  const { data: summary } = useFetch<Summary>(['admin', 'wallet', 'summary'], '/admin/wallet/summary');
  const { data: txData, isLoading } = useFetch<TxResponse>(
    ['admin', 'wallet', 'tx', type, status, debounced, String(page), String(pageSize)],
    `/admin/wallet/transactions?type=${type}&status=${status}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  const items = txData?.items ?? [];

  const handleAdjust = async () => {
    if (!adjustForm.userId || !adjustForm.amount) {
      toast.error('User ID and amount are required');
      return;
    }
    try {
      await api.post('/admin/wallet/adjust', {
        userId: adjustForm.userId,
        amount: Number(adjustForm.amount),
        type: adjustForm.type,
        description: adjustForm.description,
      });
      toast.success('Wallet adjusted');
      setAdjustModal(false);
      setAdjustForm({ userId: '', amount: 0, type: 'ADJUSTMENT', description: '' });
      qc.invalidateQueries({ queryKey: ['admin', 'wallet'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Adjustment failed');
    }
  };

  return (
    <div>
      <PageHeader
        title="Wallet"
        subtitle="User balances and transaction ledger"
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search by user…"
              className="input !w-52"
            />
            <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All Types</option>
              <option value="DEPOSIT">Deposit</option>
              <option value="WITHDRAWAL">Withdrawal</option>
              <option value="ENTRY_FEE">Entry Fee</option>
              <option value="PRIZE">Prize</option>
              <option value="REFUND">Refund</option>
              <option value="ADJUSTMENT">Adjustment</option>
              <option value="BONUS">Bonus</option>
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-36">
              <option value="">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
            </select>
            <button onClick={() => setAdjustModal(true)} className="btn-primary">+ Adjust Balance</button>
          </div>
        }
      />

      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          <StatCard label="Balance Held" value={formatKES(summary.walletBalanceHeld)} icon="👛" accent="from-gold-500 to-orange-600" />
          <StatCard label="Pending Deposits" value={formatKES(summary.pendingDeposits)} icon="⏳" accent="from-blue-500 to-navy-600" />
          <StatCard label="Pending Withdrawals" value={formatKES(summary.pendingWithdrawals)} icon="📤" accent="from-orange-500 to-navy-600" />
          <StatCard label="Total Deposits" value={formatKES(summary.totalDeposits)} icon="📥" accent="from-success-500 to-navy-600" />
          <StatCard label="Total Withdrawals" value={formatKES(summary.totalWithdrawals)} icon="📤" accent="from-danger-500 to-navy-600" />
          <StatCard label="Total Bonuses" value={formatKES(summary.totalBonuses)} icon="🎁" accent="from-purple-500 to-navy-600" />
          <StatCard label="Total Refunds" value={formatKES(summary.totalRefunds)} icon="↩️" accent="from-royal-500 to-navy-600" />
        </div>
      )}

      {isLoading ? (
        <Loader label="Loading transactions…" />
      ) : !items.length ? (
        <EmptyState icon="👛" title="No transactions" message="There are no transactions matching your filters." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Type</th>
                  <th className="table-th">Amount</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Description</th>
                  <th className="table-th">Date</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={t.user?.avatarUrl} name={t.user?.username} size={28} />
                        <span className="text-sm">{t.user?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td"><Badge status={t.type.replace('_', ' ')} /></td>
                    <td className={`table-td font-semibold ${t.amount >= 0 ? 'text-success-400' : 'text-danger-400'}`}>
                      {t.amount >= 0 ? '+' : ''}{formatKES(Math.abs(t.amount))}
                    </td>
                    <td className="table-td"><Badge status={t.status} /></td>
                    <td className="table-td">
                      <p className="max-w-xs truncate text-xs text-slate-400">{t.description}</p>
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {txData && (
            <Pagination
              page={txData.page}
              pages={txData.pages}
              total={txData.total}
              pageSize={txData.pageSize}
              onPageChange={setPage}
              onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            />
          )}
        </>
      )}

      <Modal
        open={adjustModal}
        onClose={() => setAdjustModal(false)}
        title="Adjust User Balance"
        subtitle="Credit or debit a user's wallet"
        size="md"
        footer={
          <>
            <button onClick={() => setAdjustModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleAdjust} className="btn-primary">Apply Adjustment</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">User ID</label>
            <input className="input" value={adjustForm.userId} onChange={(e) => setAdjustForm({ ...adjustForm, userId: e.target.value })} placeholder="cuid of the user" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount (KES)</label>
              <input type="number" className="input" value={adjustForm.amount || ''} onChange={(e) => setAdjustForm({ ...adjustForm, amount: Number(e.target.value) })} placeholder="e.g. 1000 or -500" />
            </div>
            <div>
              <label className="label">Type</label>
              <select className="input" value={adjustForm.type} onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}>
                <option value="ADJUSTMENT">Adjustment</option>
                <option value="BONUS">Bonus</option>
                <option value="REFUND">Refund</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={adjustForm.description} onChange={(e) => setAdjustForm({ ...adjustForm, description: e.target.value })} placeholder="Reason for adjustment" />
          </div>
        </div>
      </Modal>
    </div>
  );
}

