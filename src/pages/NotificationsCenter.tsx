import { useState } from 'react';
import { useFetch } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';

interface Stats {
  total: number;
  unread: number;
}

const emptyForm = {
  title: '',
  body: '',
  type: 'ANNOUNCEMENT',
  channel: 'ANNOUNCEMENT',
  userIds: '',
  sendEmail: false,
};

const TYPES = ['ANNOUNCEMENT', 'PUSH', 'EMAIL', 'MAINTENANCE', 'PROMO'];

export default function NotificationsCenterPage() {
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [sending, setSending] = useState(false);

  const { data: stats } = useFetch<Stats>(['admin', 'notifications', 'stats'], '/admin/notifications/stats');

  const handleSend = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('Title and body are required');
      return;
    }
    setSending(true);
    try {
      const userIds = form.userIds
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.post('/admin/notifications/send', {
        title: form.title,
        body: form.body,
        type: form.type,
        channel: form.channel,
        userIds: userIds.length ? userIds : undefined,
        sendEmail: form.sendEmail,
      });
      const recipients = res.data?.data?.recipients ?? 0;
      toast.success(`Notification sent to ${recipients} users`);
      setForm(emptyForm);
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Notification Center" subtitle="Send announcements and notifications to users" />

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:max-w-md">
          <StatCard label="Total Sent" value={stats.total} icon="🔔" accent="from-royal-500 to-navy-600" />
          <StatCard label="Unread" value={stats.unread} icon="📩" accent="from-gold-500 to-orange-600" />
        </div>
      )}

      {!stats ? (
        <Loader label="Loading stats…" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card">
            <h3 className="mb-4 text-sm font-bold text-white">Compose Notification</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Title</label>
                <input
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Scheduled maintenance tonight"
                />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea
                  className="input min-h-28"
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Write your message here…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Type</label>
                  <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Channel</label>
                  <select className="input" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                    {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Target User IDs (comma-separated, optional)</label>
                <input
                  className="input"
                  value={form.userIds}
                  onChange={(e) => setForm({ ...form, userIds: e.target.value })}
                  placeholder="Leave empty to send to all active users"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.sendEmail}
                  onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                  className="accent-royal-500"
                />
                Also send as email (if configured)
              </label>
              <button onClick={handleSend} disabled={sending} className="btn-primary w-full !py-3">
                {sending ? 'Sending…' : '🚀 Send Notification'}
              </button>
            </div>
          </div>

          <div className="card">
            <h3 className="mb-4 text-sm font-bold text-white">Tips</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex gap-2"><span>🔔</span><span><b className="text-slate-200">Announcement</b> — broadcast to all active users.</span></li>
              <li className="flex gap-2"><span>📣</span><span><b className="text-slate-200">Promo</b> — send a promotional campaign.</span></li>
              <li className="flex gap-2"><span>🛠️</span><span><b className="text-slate-200">Maintenance</b> — notify users about downtime.</span></li>
              <li className="flex gap-2"><span>✉️</span><span><b className="text-slate-200">Email</b> — mark as email channel (integration pending).</span></li>
            </ul>
            <div className="mt-4 rounded-xl border border-navy-700 bg-navy-800/50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</p>
              <div className="flex flex-wrap gap-2">
                <Badge tone="blue">Total: {stats.total}</Badge>
                <Badge tone="gold">Unread: {stats.unread}</Badge>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

