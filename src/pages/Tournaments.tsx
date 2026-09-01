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
import { formatKES, formatDate } from '@/lib/format';

interface Tournament {
  id: string;
  name: string;
  creator: { id: string; username: string; avatarUrl: string | null } | null;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  status: string;
  winner: { id: string; username: string } | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  participants: number;
  players: Array<{ id: string; username: string; avatarUrl: string | null }>;
}

interface ListResponse {
  items: Tournament[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

const emptyForm = { name: '', entryFee: 100, maxPlayers: 16, status: 'DRAFT' };

export default function TournamentsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Tournament | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Tournament | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmAction, setConfirmAction] = useState<{ type: 'cancel' | 'delete'; item: Tournament } | null>(null);

  const { data, isLoading } = useFetch<ListResponse>(
    ['admin', 'tournaments', status, String(page), String(pageSize)],
    `/admin/tournaments?status=${status}&page=${page}&pageSize=${pageSize}`
  );

  const handleSave = async () => {
    try {
      const body = { name: form.name, entryFee: Number(form.entryFee), maxPlayers: Number(form.maxPlayers), status: form.status };
      if (editing) {
        await api.patch(`/admin/tournaments/${editing.id}`, body);
        toast.success('Tournament updated');
      } else {
        await api.post('/admin/tournaments', body);
        toast.success('Tournament created');
      }
      setCreating(false);
      setEditing(null);
      setForm(emptyForm);
      qc.invalidateQueries({ queryKey: ['admin', 'tournaments'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Save failed');
    }
  };

  const handleAction = async (type: string, t: Tournament) => {
    try {
      if (type === 'delete') {
        await api.delete(`/admin/tournaments/${t.id}`);
        toast.success('Tournament deleted');
      } else {
        await api.post(`/admin/tournaments/${t.id}/cancel`);
        toast.success('Tournament cancelled');
      }
      qc.invalidateQueries({ queryKey: ['admin', 'tournaments'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirmAction(null);
    }
  };

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Tournaments"
        subtitle={`${data?.total ?? 0} tournaments`}
        actions={
          <>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input !w-44">
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button onClick={() => { setEditing(null); setForm(emptyForm); setCreating(true); }} className="btn-primary">+ New Tournament</button>
          </>
        }
      />

      {isLoading ? (
        <Loader label="Loading tournaments…" />
      ) : !items.length ? (
        <EmptyState icon="🏆" title="No tournaments" message="Create your first tournament to get started." />
      ) : (
        <>
          <div className="card overflow-x-auto !p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="table-th">Tournament</th>
                  <th className="table-th">Creator</th>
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
                {items.map((t) => (
                  <tr key={t.id} className="table-tr">
                    <td className="table-td">
                      <p className="font-semibold text-white">{t.name}</p>
                      <p className="text-xs text-slate-500">#{t.id.slice(0, 8)}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <Avatar src={t.creator?.avatarUrl} name={t.creator?.username} size={28} />
                        <span>{t.creator?.username ?? '—'}</span>
                      </div>
                    </td>
                    <td className="table-td">{formatKES(t.entryFee)}</td>
                    <td className="table-td font-semibold text-gold-400">{formatKES(t.prizePool)}</td>
                    <td className="table-td">{t.participants} / {t.maxPlayers}</td>
                    <td className="table-td"><Badge status={t.status} /></td>
                    <td className="table-td">
                      {t.winner ? <span className="text-success-400">🏆 {t.winner.username}</span> : <span className="text-slate-500">—</span>}
                    </td>
                    <td className="table-td text-xs text-slate-400">{formatDate(t.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setSelected(t)} title="View" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">👁</button>
                        <button onClick={() => { setEditing(t); setForm({ name: t.name, entryFee: t.entryFee, maxPlayers: t.maxPlayers, status: t.status }); setCreating(true); }} title="Edit" className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 text-xs hover:bg-navy-700">✏️</button>
                        {t.status !== 'CANCELLED' && t.status !== 'COMPLETED' && (
                          <button onClick={() => setConfirmAction({ type: 'cancel', item: t })} title="Cancel" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">✖</button>
                        )}
                        <button onClick={() => setConfirmAction({ type: 'delete', item: t })} title="Delete" className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs hover:bg-danger-500/20">🗑</button>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name} subtitle="Tournament details" size="lg">
        {selected && (
          <div className="space-y-4">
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
                <p className="text-xs text-slate-500">Players</p>
                <p className="font-bold text-white">{selected.participants} / {selected.maxPlayers}</p>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-800/50 p-3">
                <p className="text-xs text-slate-500">Status</p>
                <Badge status={selected.status} />
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-white">Participants ({selected.participants})</h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selected.players.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800/50 px-3 py-2">
                    <Avatar src={p.avatarUrl} name={p.username} size={26} />
                    <span className="text-sm text-white">{p.username}</span>
                  </div>
                ))}
              </div>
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
        open={creating}
        onClose={() => { setCreating(false); setEditing(null); setForm(emptyForm); }}
        title={editing ? 'Edit Tournament' : 'Create Tournament'}
        size="md"
        footer={
          <>
            <button onClick={() => { setCreating(false); setEditing(null); setForm(emptyForm); }} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} className="btn-primary" disabled={!form.name.trim()}>
              {editing ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Weekend Warriors Cup" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Entry Fee (KES)</label>
              <input type="number" min={0} className="input" value={form.entryFee} onChange={(e) => setForm({ ...form, entryFee: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Max Players</label>
              <input type="number" min={2} className="input" value={form.maxPlayers} onChange={(e) => setForm({ ...form, maxPlayers: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="DRAFT">Draft</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">
            Prize pool will be set to 90% of (entry fee × max players).
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && handleAction(confirmAction.type, confirmAction.item)}
        title={confirmAction ? `Confirm ${confirmAction.type}` : ''}
        message={
          confirmAction?.type === 'cancel'
            ? `Cancel ${confirmAction.item.name} and refund all participants?`
            : `Permanently delete ${confirmAction?.item.name}?`
        }
        confirmLabel={confirmAction?.type === 'cancel' ? 'Cancel & Refund' : 'Delete'}
        danger={confirmAction?.type === 'delete'}
      />
    </div>
  );
}

