import {
  LayoutDashboard,
  FolderTree,
  Users,
  CalendarDays,
  Vote as VoteIcon,
  Settings,
  LogOut,
  Trophy,
  X,
} from 'lucide-react';

export type AdminPage =
  | 'dashboard'
  | 'categories'
  | 'candidates'
  | 'events'
  | 'votes'
  | 'settings';

type AdminSidebarProps = {
  current: AdminPage;
  onNavigate: (page: AdminPage) => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

const items: { id: AdminPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'categories', label: 'Catégories', icon: FolderTree },
  { id: 'candidates', label: 'Candidats', icon: Users },
  { id: 'events', label: 'Événements', icon: CalendarDays },
  { id: 'votes', label: 'Votes', icon: VoteIcon },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export function AdminSidebar({
  current,
  onNavigate,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-ink-900 text-white flex flex-col z-50 transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } flex-shrink-0`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center">
              <Trophy className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-lg leading-none">REWARDS</p>
              <p className="text-[10px] text-ink-400 mt-0.5">Administration</p>
            </div>
          </div>
          <button onClick={onCloseMobile} className="lg:hidden text-ink-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const Icon = item.icon;
            const active = current === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-gold-400/10 text-gold-300'
                    : 'text-ink-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-gold-400' : ''}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/5">
          <button
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-ink-300 hover:text-white hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
}
