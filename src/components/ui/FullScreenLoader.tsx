export default function FullScreenLoader() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-navy-950">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-navy-700 border-t-royal-500" />
        <p className="text-sm font-medium text-slate-400">Loading ArenaX Admin…</p>
      </div>
    </div>
  );
}

