import { ReactNode } from 'react';

type Tone = 'green' | 'red' | 'gold' | 'blue' | 'slate' | 'purple' | 'orange';

const tones: Record<Tone, string> = {
  green: 'bg-success-500/15 text-success-400 border-success-500/30',
  red: 'bg-danger-500/15 text-danger-400 border-danger-500/30',
  gold: 'bg-gold-500/15 text-gold-400 border-gold-500/30',
  blue: 'bg-royal-500/15 text-royal-400 border-royal-500/30',
  slate: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  purple: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  orange: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
};

const statusTone: Record<string, Tone> = {
  ACTIVE: 'green',
  OPEN: 'green',
  COMPLETED: 'green',
  APPROVED: 'green',
  VERIFIED: 'green',
  SUCCESS: 'green',
  PENDING: 'gold',
  IN_PROGRESS: 'blue',
  ACCEPTED: 'blue',
  SUSPENDED: 'orange',
  ESCALATED: 'orange',
  MANUAL_REVIEW: 'orange',
  PENDING_KYC: 'orange',
  REJECTED: 'red',
  BANNED: 'red',
  CANCELLED: 'red',
  REFUNDED: 'red',
  FAILED: 'red',
  CLOSED: 'slate',
  RESOLVED: 'green',
  REVERSED: 'orange',
  RETRY: 'gold',
  DRAFT: 'slate',
  HIDDEN: 'slate',
  UNVERIFIED: 'slate',
  CLEAR: 'green',
  FLAGGED: 'orange',
  UNDER_REVIEW: 'gold',
  RESTRICTED: 'red',
  PROCESSING: 'blue',
  PAID: 'green',
};

export function Badge({ status, tone, children, className }: { status?: string; tone?: Tone; children?: ReactNode; className?: string }) {
  const t = tone ?? (status ? statusTone[status] ?? 'slate' : 'slate');
  return (
    <span
         className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tones[t]} ${className ?? ''}`}
    >
      {children ?? (status ? status.replace(/_/g, ' ') : '—')}
    </span>
  );
}

export function Dot({ color }: { color?: string }) {
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ background: color ?? '#22C55E' }}
    />
  );
}

