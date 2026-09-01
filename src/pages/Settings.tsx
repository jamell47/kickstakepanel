import { useState } from 'react';
import { useFetch } from '@/hooks/useAdminApi';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHeader from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { Badge } from '@/components/ui/Badge';

interface Settings {
  id: number;
  platformName: string;
  logoUrl: string | null;
  primaryColor: string;
  maintenanceMode: boolean;
  withdrawalLimitMin: number;
  withdrawalLimitMax: number;
  withdrawalFeePercent: number;
  withdrawalFeeFixed: number;
  dailyWithdrawalLimit: number;
  withdrawalsEnabled: boolean;
  minDeposit: number;
  maxDeposit: number;
  platformFeePercent: number;
  aiEnabled: boolean;
  aiConfidenceThreshold: number;
  darajaConsumerKey: string | null;
  darajaConsumerSecret: string | null;
  darajaPasskey: string | null;
  darajaShortcode: string | null;
  firebaseServerKey: string | null;
  cloudinaryCloudName: string | null;
  cloudinaryApiKey: string | null;
  cloudinaryApiSecret: string | null;
  socketUrl: string | null;
  updatedAt: string;
}

export default function SettingsPage() {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { data, isLoading } = useFetch<Settings>(['admin', 'settings'], '/admin/settings');
  const [form, setForm] = useState<Settings | null>(null);

  // Initialize form from data when loaded
  const init = (d: Settings) => setForm((prev) => prev ?? { ...d });

  const handleSave = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const res = await api.patch('/admin/settings', {
        platformName: form.platformName,
        logoUrl: form.logoUrl,
        primaryColor: form.primaryColor,
        maintenanceMode: form.maintenanceMode,
        withdrawalLimitMin: Number(form.withdrawalLimitMin),
        withdrawalLimitMax: Number(form.withdrawalLimitMax),
        withdrawalFeePercent: Number(form.withdrawalFeePercent),
        withdrawalFeeFixed: Number(form.withdrawalFeeFixed),
        dailyWithdrawalLimit: Number(form.dailyWithdrawalLimit),
        withdrawalsEnabled: form.withdrawalsEnabled,
        minDeposit: Number(form.minDeposit),
        maxDeposit: Number(form.maxDeposit),
        platformFeePercent: Number(form.platformFeePercent),
        aiEnabled: form.aiEnabled,
        aiConfidenceThreshold: Number(form.aiConfidenceThreshold),
        darajaConsumerKey: form.darajaConsumerKey,
        darajaConsumerSecret: form.darajaConsumerSecret,
        darajaPasskey: form.darajaPasskey,
        darajaShortcode: form.darajaShortcode,
        firebaseServerKey: form.firebaseServerKey,
        cloudinaryCloudName: form.cloudinaryCloudName,
        cloudinaryApiKey: form.cloudinaryApiKey,
        cloudinaryApiSecret: form.cloudinaryApiSecret,
        socketUrl: form.socketUrl,
      });
      if (res.data?.data) {
        setForm(res.data.data);
        toast.success('Settings saved');
      }
    } catch (e) {
      toast.error((e as any)?.response?.data?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <Loader label="Loading settings…" />;
  if (!data) return <Loader label="Loading settings…" />;
  if (!form) init(data);

  if (!form) return <Loader label="Initializing…" />;

  return (
    <div>
      <PageHeader
        title="Platform Settings"
        subtitle="Configure global platform behavior"
        actions={<button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Changes'}</button>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Branding */}
        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Branding</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Platform Name</label>
              <input className="input" value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} />
            </div>
            <div>
              <label className="label">Logo URL</label>
              <input className="input" value={form.logoUrl ?? ''} onChange={(e) => setForm({ ...form, logoUrl: e.target.value || null })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Primary Color</label>
                <input type="color" className="h-11 w-full rounded-xl border border-navy-600 bg-navy-800" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} />
              </div>
              <div>
                <label className="label">Socket URL</label>
                <input className="input" value={form.socketUrl ?? ''} onChange={(e) => setForm({ ...form, socketUrl: e.target.value || null })} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} className="accent-royal-500" />
              Maintenance mode
              {form.maintenanceMode && <Badge tone="red">Active</Badge>}
            </label>
          </div>
        </div>

        {/* Financial limits */}
        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Financial Limits</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Min Withdrawal (KES)</label>
              <input type="number" className="input" value={form.withdrawalLimitMin} onChange={(e) => setForm({ ...form, withdrawalLimitMin: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Max Withdrawal (KES)</label>
              <input type="number" className="input" value={form.withdrawalLimitMax} onChange={(e) => setForm({ ...form, withdrawalLimitMax: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Withdrawal Fee (%)</label>
              <input type="number" className="input" value={form.withdrawalFeePercent} onChange={(e) => setForm({ ...form, withdrawalFeePercent: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Withdrawal Fee (KES fixed)</label>
              <input type="number" className="input" value={form.withdrawalFeeFixed} onChange={(e) => setForm({ ...form, withdrawalFeeFixed: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Daily Withdrawal Limit (KES)</label>
              <input type="number" className="input" value={form.dailyWithdrawalLimit} onChange={(e) => setForm({ ...form, dailyWithdrawalLimit: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Min Deposit (KES)</label>
              <input type="number" className="input" value={form.minDeposit} onChange={(e) => setForm({ ...form, minDeposit: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Max Deposit (KES)</label>
              <input type="number" className="input" value={form.maxDeposit} onChange={(e) => setForm({ ...form, maxDeposit: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Platform Fee (%)</label>
              <input type="number" className="input" value={form.platformFeePercent} onChange={(e) => setForm({ ...form, platformFeePercent: Number(e.target.value) })} />
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.withdrawalsEnabled} onChange={(e) => setForm({ ...form, withdrawalsEnabled: e.target.checked })} className="accent-royal-500" />
            Withdrawals enabled
            {!form.withdrawalsEnabled && <Badge tone="red">Disabled</Badge>}
          </label>
        </div>

        {/* AI settings */}
        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">AI Referee</h3>
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" checked={form.aiEnabled} onChange={(e) => setForm({ ...form, aiEnabled: e.target.checked })} className="accent-royal-500" />
              Enable AI referee
            </label>
            <div>
              <label className="label">Confidence Threshold ({form.aiConfidenceThreshold})</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={form.aiConfidenceThreshold}
                onChange={(e) => setForm({ ...form, aiConfidenceThreshold: Number(e.target.value) })}
                className="w-full accent-royal-500"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>0</span>
                <span>0.5</span>
                <span>1</span>
              </div>
            </div>
          </div>
        </div>

        {/* Integrations */}
        <div className="card">
          <h3 className="mb-4 text-sm font-bold text-white">Integrations</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Daraja Consumer Key</label>
              <input type="password" className="input" value={form.darajaConsumerKey ?? ''} onChange={(e) => setForm({ ...form, darajaConsumerKey: e.target.value || null })} />
            </div>
            <div>
              <label className="label">Daraja Consumer Secret</label>
              <input type="password" className="input" value={form.darajaConsumerSecret ?? ''} onChange={(e) => setForm({ ...form, darajaConsumerSecret: e.target.value || null })} />
            </div>
            <div>
              <label className="label">Daraja Passkey</label>
              <input type="password" className="input" value={form.darajaPasskey ?? ''} onChange={(e) => setForm({ ...form, darajaPasskey: e.target.value || null })} />
            </div>
            <div>
              <label className="label">Daraja Shortcode</label>
              <input className="input" value={form.darajaShortcode ?? ''} onChange={(e) => setForm({ ...form, darajaShortcode: e.target.value || null })} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

