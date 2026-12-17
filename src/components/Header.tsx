import { Trophy, Menu, X, Sun, Moon, Globe, Info, Settings as SettingsIcon } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { Modal, ModalHeader } from '@/components/Modal';

type PublicPage = 'home' | 'categories' | 'archives' | 'about';

type HeaderProps = {
  current: PublicPage;
  onNavigate: (page: PublicPage) => void;
  onLogoClick: () => void;
};

const navItems: { id: PublicPage; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'categories', label: 'Catégories' },
  { id: 'archives', label: 'Archives' },
  { id: 'about', label: 'À propos' },
];

export function Header({ current, onNavigate, onLogoClick }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  function handleNav(page: PublicPage) {
    onNavigate(page);
    setMobileOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-ink-950/80 backdrop-blur-lg border-b border-ink-100 dark:border-ink-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <button onClick={onLogoClick} className="flex items-center gap-2.5 flex-shrink-0">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center shadow-md shadow-gold-500/20">
                <Trophy className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="font-display font-bold text-lg text-ink-900 dark:text-white leading-none">REWARDS</p>
                <p className="text-[10px] text-ink-400 mt-0.5">Awards & Voting</p>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    current === item.id
                      ? 'text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10'
                      : 'text-ink-600 dark:text-ink-300 hover:text-ink-900 dark:hover:text-white hover:bg-ink-50 dark:hover:bg-ink-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setSettingsOpen(true)}
                className="p-2 rounded-lg text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800 transition-colors"
                aria-label="Paramètres"
              >
                <SettingsIcon className="h-5 w-5" />
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden p-2 rounded-lg text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800 transition-colors"
                aria-label="Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <nav className="md:hidden py-3 border-t border-ink-100 dark:border-ink-800 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    current === item.id
                      ? 'text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10'
                      : 'text-ink-600 dark:text-ink-300 hover:bg-ink-50 dark:hover:bg-ink-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)}>
        <ModalHeader title="Paramètres" onClose={() => setSettingsOpen(false)} />
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? <Moon className="h-5 w-5 text-ink-400" /> : <Sun className="h-5 w-5 text-gold-400" />}
              <div>
                <p className="text-sm font-medium text-ink-900 dark:text-white">Mode d'affichage</p>
                <p className="text-xs text-ink-400">{theme === 'dark' ? 'Sombre' : 'Clair'}</p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative w-12 h-7 rounded-full transition-colors ${theme === 'dark' ? 'bg-gold-400' : 'bg-ink-300'}`}
            >
              <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${theme === 'dark' ? 'translate-x-5' : ''}`} />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-ink-100 dark:border-ink-700">
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 text-ink-400" />
              <div>
                <p className="text-sm font-medium text-ink-900 dark:text-white">Langue</p>
                <p className="text-xs text-ink-400">Français</p>
              </div>
            </div>
            <select
              className="px-3 py-1.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white"
              defaultValue="fr"
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-ink-100 dark:border-ink-700">
            <Info className="h-5 w-5 text-ink-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink-900 dark:text-white">À propos de l'événement</p>
              <p className="text-xs text-ink-400 mt-1">
                REWARDS — Cérémonie annuelle récompensant les talents. Votez pour vos candidats préférés
                dans chaque catégorie. Un vote par adresse email et par catégorie.
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
