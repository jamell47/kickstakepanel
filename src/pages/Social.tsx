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
import { formatDate } from '@/lib/format';

interface Post {
  id: string;
  content: string;
  imageUrl: string | null;
  hidden: boolean;
  likes: number;
  comments: number;
  reports: number;
  createdAt: string;
  user: { id: string; username: string; avatarUrl: string | null } | null;
}

interface Comment {
  id: string;
  content: string;
  hidden: boolean;
  createdAt: string;
  user: { id: string; username: string; avatarUrl: string | null } | null;
  post: { id: string; content: string } | null;
}

interface ListResponse {
  items: Post[] | Comment[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

type Tab = 'posts' | 'comments';

export default function SocialPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('posts');
  const [showHidden, setShowHidden] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [warnTarget, setWarnTarget] = useState<{ id: string; username: string } | null>(null);
  const [warnReason, setWarnReason] = useState('');
  const [confirm, setConfirm] = useState<{ kind: 'post-delete' | 'post-hide' | 'comment-delete'; id: string } | null>(null);

  const url = tab === 'posts' ? '/admin/social/posts' : '/admin/social/comments';
  const queryKey = ['admin', 'social', tab, String(showHidden), String(page), String(pageSize)];

  const { data, isLoading } = useFetch<ListResponse>(
    queryKey,
    `${url}?hidden=${showHidden ? 'true' : ''}&page=${page}&pageSize=${pageSize}`
  );

  const items = data?.items ?? [];

  const handlePostAction = async (id: string, action: 'delete' | 'hide' | 'unhide') => {
    try {
      if (action === 'delete') {
        await api.delete(`/admin/social/posts/${id}`);
        toast.success('Post deleted');
      } else {
        await api.patch(`/admin/social/posts/${id}/hide`, { hidden: action === 'hide' });
        toast.success(action === 'hide' ? 'Post hidden' : 'Post unhidden');
      }
      qc.invalidateQueries({ queryKey: ['admin', 'social'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirm(null);
    }
  };

  const handleCommentDelete = async (id: string) => {
    try {
      await api.delete(`/admin/social/comments/${id}`);
      toast.success('Comment deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'social'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setConfirm(null);
    }
  };

  const handleWarn = async () => {
    if (!warnTarget) return;
    try {
      await api.post(`/admin/social/users/${warnTarget.id}/warn`, { reason: warnReason });
      toast.success(`Warned ${warnTarget.username}`);
      qc.invalidateQueries({ queryKey: ['admin', 'social'] });
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Action failed');
    } finally {
      setWarnTarget(null);
      setWarnReason('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Social Feed"
        subtitle={`${data?.total ?? 0} ${tab}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-navy-700 bg-navy-900 p-1">
              <button
                onClick={() => { setTab('posts'); setPage(1); }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${tab === 'posts' ? 'bg-royal-500 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Posts
              </button>
              <button
                onClick={() => { setTab('comments'); setPage(1); }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${tab === 'comments' ? 'bg-royal-500 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Comments
              </button>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={showHidden}
                onChange={(e) => { setShowHidden(e.target.checked); setPage(1); }}
                className="accent-royal-500"
              />
              Show hidden
            </label>
          </div>
        }
      />

      {isLoading ? (
        <Loader label="Loading social feed…" />
      ) : !items.length ? (
        <EmptyState icon="💬" title="No content" message="The social feed is quiet right now." />
      ) : (
        <>
          {tab === 'posts' ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(items as Post[]).map((p) => (
                <div key={p.id} className={`card ${p.hidden ? 'opacity-60' : ''}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar src={p.user?.avatarUrl} name={p.user?.username} size={34} />
                      <div>
                        <p className="text-sm font-semibold text-white">{p.user?.username ?? '—'}</p>
                        <p className="text-xs text-slate-500">{formatDate(p.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {p.hidden && <Badge tone="slate">Hidden</Badge>}
                      {p.reports > 0 && <Badge tone="red">{p.reports} reports</Badge>}
                    </div>
                  </div>
                  <p className="mb-3 line-clamp-3 text-sm text-slate-300">{p.content}</p>
                  {p.imageUrl && (
                    <img src={p.imageUrl} alt="post" className="mb-3 h-32 w-full rounded-xl object-cover" />
                  )}
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>❤️ {p.likes} · 💬 {p.comments}</span>
                    <div className="flex gap-1">
                      <button onClick={() => setSelectedPost(p)} className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 hover:bg-navy-700">View</button>
                      {p.hidden ? (
                        <button onClick={() => handlePostAction(p.id, 'unhide')} className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 hover:bg-navy-700">Unhide</button>
                      ) : (
                        <button onClick={() => setConfirm({ kind: 'post-hide', id: p.id })} className="rounded-lg border border-navy-600 bg-navy-800 px-2 py-1 hover:bg-navy-700">Hide</button>
                      )}
                      <button onClick={() => setConfirm({ kind: 'post-delete', id: p.id })} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-danger-400 hover:bg-danger-500/20">Delete</button>
                      {p.user && (
                        <button onClick={() => setWarnTarget({ id: p.user!.id, username: p.user!.username })} className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-2 py-1 text-gold-400 hover:bg-gold-500/20">⚠ Warn</button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card overflow-x-auto !p-0">
              <table className="table-base">
                <thead>
                  <tr>
                    <th className="table-th">Author</th>
                    <th className="table-th">Comment</th>
                    <th className="table-th">On Post</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Created</th>
                    <th className="table-th">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(items as Comment[]).map((c) => (
                    <tr key={c.id} className="table-tr">
                      <td className="table-td">
                        <div className="flex items-center gap-2">
                          <Avatar src={c.user?.avatarUrl} name={c.user?.username} size={28} />
                          <span className="text-sm">{c.user?.username ?? '—'}</span>
                        </div>
                      </td>
                      <td className="table-td max-w-xs">
                        <p className="truncate text-slate-300">{c.content}</p>
                      </td>
                      <td className="table-td max-w-xs">
                        <p className="truncate text-xs text-slate-500">{c.post?.content ?? '—'}</p>
                      </td>
                      <td className="table-td">{c.hidden ? <Badge tone="slate">Hidden</Badge> : <Badge tone="green">Visible</Badge>}</td>
                      <td className="table-td text-xs text-slate-400">{formatDate(c.createdAt)}</td>
                      <td className="table-td">
                        <button onClick={() => setConfirm({ kind: 'comment-delete', id: c.id })} className="rounded-lg border border-danger-500/30 bg-danger-500/10 px-2 py-1 text-xs text-danger-400 hover:bg-danger-500/20">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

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

      <Modal open={!!selectedPost} onClose={() => setSelectedPost(null)} title="Post details" size="md">
        {selectedPost && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={selectedPost.user?.avatarUrl} name={selectedPost.user?.username} size={40} />
              <div>
                <p className="font-semibold text-white">{selectedPost.user?.username ?? '—'}</p>
                <p className="text-xs text-slate-500">{formatDate(selectedPost.createdAt)}</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{selectedPost.content}</p>
            {selectedPost.imageUrl && (
              <img src={selectedPost.imageUrl} alt="post" className="w-full rounded-xl object-cover" />
            )}
            <div className="flex gap-2 text-sm text-slate-400">
              <span>❤️ {selectedPost.likes} likes</span>
              <span>💬 {selectedPost.comments} comments</span>
              <span>🚩 {selectedPost.reports} reports</span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!warnTarget}
        onClose={() => { setWarnTarget(null); setWarnReason(''); }}
        title={`Warn ${warnTarget?.username}`}
        size="sm"
        footer={
          <>
            <button onClick={() => { setWarnTarget(null); setWarnReason(''); }} className="btn-secondary">Cancel</button>
            <button onClick={handleWarn} className="btn-gold">Send Warning</button>
          </>
        }
      >
        <label className="label">Reason</label>
        <textarea
          className="input min-h-24"
          value={warnReason}
          onChange={(e) => setWarnReason(e.target.value)}
          placeholder="Why is this user being warned?"
        />
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === 'post-delete') handlePostAction(confirm.id, 'delete');
          else if (confirm.kind === 'post-hide') handlePostAction(confirm.id, 'hide');
          else handleCommentDelete(confirm.id);
        }}
        title={
          confirm?.kind === 'post-delete'
            ? 'Delete post?'
            : confirm?.kind === 'post-hide'
              ? 'Hide post?'
              : 'Delete comment?'
        }
        message="This action cannot be undone."
        confirmLabel={confirm?.kind === 'post-hide' ? 'Hide' : 'Delete'}
        danger={confirm?.kind !== 'post-hide'}
      />
    </div>
  );
}

