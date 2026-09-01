export function Loader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-600 border-t-royal-500" />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

