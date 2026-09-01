import { useAuth } from '@/context/AuthContext';
import Avatar from '@/components/ui/Avatar';

export default function TopNavbar() {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-navy-700 bg-navy-950/80 px-6 backdrop-blur-lg">
      <div>
        <h2 className="text-sm font-semibold text-slate-300">
          <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-success-400" />
          Live
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <button
          title="Notifications"
          className="relative rounded-xl border border-navy-700 bg-navy-900 p-2.5 text-slate-300 transition-colors hover:bg-navy-800"
        >
          <span>🔔</span>
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger-500 text-[10px] font-bold text-white">
            3
          </span>
        </button>
        <div className="flex items-center gap-3">
          <Avatar src={user?.avatarUrl} name={user?.username} size={36} />
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-white">{user?.username}</p>
            <p className="text-xs text-slate-500">{user?.adminRole ?? 'ADMIN'}</p>
          </div>
        </div>
      </div>
    </header>
  );
}


