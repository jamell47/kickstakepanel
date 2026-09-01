import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function ToastContainer({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  const styles: Record<ToastItem['type'], string> = {
    success: 'border-success-500/40 bg-success-500/15 text-success-400',
    error: 'border-danger-500/40 bg-danger-500/15 text-danger-400',
    info: 'border-royal-500/40 bg-royal-500/15 text-royal-400',
  };
  const icons: Record<ToastItem['type'], string> = { success: '✓', error: '✕', info: 'ℹ' };

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-card backdrop-blur ${styles[t.type]}`}
            onClick={() => onDismiss(t.id)}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-current text-navy-950">
              {icons[t.type]}
            </span>
            <p>{t.message}</p>
            <button className="ml-auto opacity-60 hover:opacity-100">✕</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

