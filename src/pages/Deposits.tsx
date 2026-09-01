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
import { formatKES, formatDate, timeAgo } from '@/lib/format';

interface Deposit {
  id: string;
  transactionId: string;
  userId: string;
  user: { id: string; username: string; avatarUrl: string | null } | null;
  phone: string;
  amount: number;
  status: string;
  mpesaReceipt: string | null;
  resultCode: number | null;
  resultDescription: string | null;
  createdAt: string;
}

interface ListResponse {
  items: Deposit[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function DepositsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'deposits', status, debounced, String(page), String(pageSize)],
    `/admin/deposits?status=${status}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'retry') => {
    try {
      await api.post(`/admin/deposits/${id}/${action}`);
      toast.success(`Deposit ${action}d`);
      qc.invalidateQueries({ queryKey: ['admin', 'deposits'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Deposits"
        subtitle={`${data?.total ?? 0} M-Pesa deposits`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search receipt / phone / request…"
              className="input !w-60"
            />
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading deposits…" />
      ) : !items.length ? (
        <EmptyState icon="📥" title="No deposits" message="There are no deposits matching your filters." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Phone</th>
                  <th className="table-th">Amount</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Receipt</th>
                  <th className="table-th">Result</th>
                  <th className="table-th">Date</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={d.user?.avatarUrl} name={d.user?.username} size={28} />
                        <span className="text-sm">{d.user?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">{d.phone}</td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(d.amount)}</td>
                    <td className="table-td"><Badge status={d.status} /></td>
                    <td className="table-td text-xs text-slate-400">{d.mpesaReceipt ?? '—'}</td>
                    <td className="table-td text-xs text-slate-500">{d.resultDescription ?? '—'}</td>
                    <td className="table-td text-xs text-slate-400">{timeAgo(d.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        {d.status === 'PENDING' && (
                          <>
                            <button onClick={() => handleAction(d.id, 'approve')} className="rounded-lg border border-success-500/30 bg-success-500/10 px-2 py-1 text-xs text-success-400 hover:bg-success-500/20">✓ Approve</button>
                            <button onClick={() => handleAction(d.id, 'reject')} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">✕ Reject</button>
                          </>
                        )}
                        {d.status !== 'COMPLETED' && (
                          <button onClick={() => handleAction(d.id, 'retry')} className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">↻ Retry</button>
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
    </div>
  );
}

