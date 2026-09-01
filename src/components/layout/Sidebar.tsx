import { NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const sections = [
  {
    label: 'General',
    items: [
      { to: '/', label: 'Overview', icon: '📊', end: true },
      { to: '/users', label: 'Users', icon: '👥' },
      { to: '/permissions', label: 'Permissions', icon: '🔐' },
      { to: '/audit-logs', label: 'Audit Logs', icon: '🧾' },
    ],
  },
  {
    label: 'Gaming',
    items: [
      { to: '/challenges', label: 'Challenges', icon: '⚔️' },
      { to: '/matches', label: 'Matches', icon: '🎮' },
      { to: '/match-reviews', label: 'Match Reviews', icon: '🔍' },
      { to: '/tournaments', label: 'Tournaments', icon: '🏆' },
      { to: '/ai-referee', label: 'AI Referee', icon: '🤖' },
      { to: '/disputes', label: 'Dispute Center', icon: '⚖️' },
    ],
  },
  {
    label: 'Community',
    items: [{ to: '/social', label: 'Social Feed', icon: '💬' }],
  },
  {
    label: 'Finance',
    items: [
      { to: '/wallet', label: 'Wallet', icon: '👛' },
      { to: '/deposits', label: 'Deposits', icon: '📥' },
      { to: '/withdrawals', label: 'Withdrawals', icon: '📤' },
      { to: '/risk', label: 'Fraud & Risk', icon: '🛡️' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/notifications', label: 'Notifications', icon: '🔔' },
      { to: '/settings', label: 'Settings', icon: '⚙️' },
    ],
  },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-navy-700 bg-navy-900/95 lg:flex">
      <div className="flex h-16 items-center gap-2 border-b border-navy-700 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-royal-500 to-navy-600 text-lg shadow-glow">
          ⚽
        </div>
        <div>
          <p className="text-sm font-bold text-white">Kickstake</p>
          <p className="text-[10px] font-medium uppercase tracking-widest text-gold-400">Admin Panel</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-royal-500/15 text-royal-400 shadow-glow'
                        : 'text-slate-400 hover:bg-navy-800 hover:text-slate-200'
                    }`
                  }
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-navy-700 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold-500 to-orange-600 text-xs font-bold text-navy-900">
            {user?.username?.[0]?.toUpperCase() ?? 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.username}</p>
            <p className="truncate text-xs text-slate-500">{user?.adminRole ?? 'ADMIN'}</p>
          </div>
          <button
            onClick={logout}
            title="Logout"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-navy-800 hover:text-danger-400"
          >
            ⎋
          </button>
        </div>
      </div>
    </aside>
  );
}

