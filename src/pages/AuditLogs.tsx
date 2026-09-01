import { useState } from 'react';
import { useFetch } from '@/hooks/useAdminApi';
import PageHeader from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { formatDate } from '@/lib/format';

interface Log {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
  admin: { id: string; username: string } | null;
  user: { id: string; username: string } | null;
}

interface ListResponse {
  items: Log[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

const ACTION_TONES: Record<string, 'green' | 'red' | 'gold' | 'blue' | 'orange' | 'slate'> = {
  LOGIN: 'blue',
  LOGOUT: 'slate',
  USER_UPDATE: 'blue',
  USER_DELETE: 'red',
  USER_SUSPENDED: 'orange',
  USER_ACTIVE: 'green',
  USER_BANNED: 'red',
  USER_VERIFY: 'green',
  USER_RESET_PASSWORD: 'gold',
  WALLET_ADJUST: 'gold',
  WALLET_FREEZE: 'orange',
  DEPOSIT_APPROVE: 'green',
  DEPOSIT_REJECT: 'red',
  WITHDRAWAL_APPROVE: 'green',
  WITHDRAWAL_REJECT: 'red',
  WITHDRAWAL_REVERSE: 'orange',
  CHALLENGE_CANCEL: 'red',
  CHALLENGE_REFUND: 'gold',
  MATCH_OVERRIDE_WINNER: 'blue',
  DISPUTE_REFUND: 'gold',
  DISPUTE_DECLARE_WINNER: 'green',
  ROLE_UPDATE: 'blue',
  SETTINGS_UPDATE: 'gold',
};

export default function AuditLogsPage() {
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'audit-logs', action, entity, debounced, String(page), String(pageSize)],
    `/admin/audit-logs?action=${action}&entity=${entity}&search=${encodeURIComponent(debounced)}&page=${page}&pageSize=${pageSize}`
  );

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        subtitle={`${data?.total ?? 0} recorded actions`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => { setDebounced(e.target.value); setPage(1); }, 300);
              }}
              placeholder="Search by admin/user…"
              className="input !w-52"
            />
            <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="input !w-48">
              <option value="">All Actions</option>
              <option value="LOGIN">Login</option>
              <option value="USER_UPDATE">User Update</option>
              <option value="USER_DELETE">User Delete</option>
              <option value="WALLET_ADJUST">Wallet Adjust</option>
              <option value="DEPOSIT_APPROVE">Deposit Approve</option>
              <option value="WITHDRAWAL_APPROVE">Withdrawal Approve</option>
              <option value="CHALLENGE_CANCEL">Challenge Cancel</option>
              <option value="MATCH_OVERRIDE_WINNER">Match Override</option>
              <option value="DISPUTE_REFUND">Dispute Refund</option>
              <option value="ROLE_UPDATE">Role Update</option>
              <option value="SETTINGS_UPDATE">Settings Update</option>
            </select>
            <select value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} className="input !w-40">
              <option value="">All Entities</option>
              <option value="User">User</option>
              <option value="Match">Match</option>
              <option value="Challenge">Challenge</option>
              <option value="Tournament">Tournament</option>
              <option value="Dispute">Dispute</option>
              <option value="WithdrawalRequest">Withdrawal</option>
              <option value="MpesaPayment">Deposit</option>
              <option value="AiReview">AI Review</option>
              <option value="PlatformSettings">Settings</option>
            </select>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading audit logs…" />
      ) : !items.length ? (
        <EmptyState icon="🧾" title="No audit logs" message="There are no log entries matching your filters." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Action</th>
                  <th className="table-th">Entity</th>
                  <th className="table-th">Admin</th>
                  <th className="table-th">Target User</th>
                  <th className="table-th">IP</th>
                  <th className="table-th">Metadata</th>
                  <th className="table-th">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {items.map((l) => (
                  <tr key={l.id} className="table-tr">
                    <td className="table-td">
                      <Badge status={l.action} tone={ACTION_TONES[l.action] ?? 'slate'}>{l.action.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="table-td text-xs text-slate-400">{l.entity}{l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ''}</td>
                    <td className="table-td text-sm">{l.admin?.username ?? '—'}</td>
                    <td className="table-td text-sm">{l.user?.username ?? '—'}</td>
                    <td className="table-td text-xs text-slate-500">{l.ip ?? '—'}</td>
                    <td className="table-td">
                      {l.metadata ? (
                        <pre className="max-w-xs truncate text-xs text-slate-400">{JSON.stringify(l.metadata)}</pre>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatDate(l.createdAt)}</td>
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

