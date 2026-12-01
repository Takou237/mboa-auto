import { Bell, Menu, PlusCircle, Search, SlidersHorizontal, User as UserIcon, Wrench, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Header() {
  const { lang, setLang, user, unreadNotificationsCount } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#2B2D35] bg-[#1C1D22] text-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex shrink-0 items-center gap-2">
            <span className="inline-block h-5 w-2.5 rounded-xs bg-[#FA3C00]" />
            <span className="text-lg font-black tracking-tight text-white sm:text-[22px]">
              MboaAuto<span className="text-[#FA3C00]">.cm</span>
            </span>
          </Link>
          <span className="hidden text-xs leading-tight text-gray-300 sm:inline-block">
            {lang === 'fr' ? (
              <>
                Le plus grand marché
                <br />
                automobile du Cameroun
              </>
            ) : (
              <>
                Cameroon’s largest
                <br />
                automotive marketplace
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/garages"
            className="hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-[#2B2D35] hover:text-white md:flex"
          >
            <Wrench className="h-4 w-4 text-[#FA3C00]" />
            <span>Garages</span>
          </Link>

          <Link
            to="/vendre"
            className="hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-[#2B2D35] hover:text-white md:flex"
          >
            <PlusCircle className="h-4 w-4 text-[#FA3C00]" />
            <span>{lang === 'fr' ? 'Vendre' : 'Sell'}</span>
          </Link>

          <Link
            to="/compte?tab=notifications"
            title={lang === 'fr' ? 'Alertes & Notifications' : 'Notifications'}
            className="relative rounded-full p-2 text-gray-300 transition hover:bg-[#2B2D35] hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FA3C00] px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link
              to="/compte"
              title={`${user.company_name || user.name} — ${lang === 'fr' ? 'Mon espace' : 'My account'}`}
              aria-label={lang === 'fr' ? 'Mon profil' : 'My profile'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-xs font-extrabold tracking-tight text-white ring-2 ring-purple-400/30 transition hover:bg-[#5B21B6] hover:ring-purple-400/60"
            >
              {getInitials(user.company_name || user.name) || <UserIcon className="h-4 w-4" />}
            </Link>
          ) : (
            <Link
              to="/connexion"
              title={lang === 'fr' ? 'Connexion' : 'Sign in'}
              aria-label={lang === 'fr' ? 'Connexion' : 'Sign in'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-white ring-2 ring-purple-400/30 transition hover:bg-[#5B21B6] hover:ring-purple-400/60"
            >
              <UserIcon className="h-4 w-4" />
            </Link>
          )}

          {/* Switch langue FR / EN */}
          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            title="Changer de langue"
            className="flex items-center gap-1 rounded border border-[#2B2D35] bg-[#141519] px-2 py-1 text-[11px] font-bold text-gray-200 hover:border-gray-500"
          >
            <span>{lang.toUpperCase()}</span>
          </button>

          {/* Bouton menu mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="rounded-md p-2 text-gray-200 transition hover:bg-[#2B2D35] hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {mobileMenuOpen && (
        <nav className="border-t border-[#2B2D35] bg-[#141519] px-4 py-3 md:hidden">
          <div className="grid gap-1.5">
            <Link
              to="/recherche"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <Search className="h-4 w-4 text-[#FA3C00]" />
              <span>{lang === 'fr' ? 'Rechercher un véhicule' : 'Search vehicles'}</span>
            </Link>
            <Link
              to="/recherche-detaillee"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#FA3C00]" />
              <span>{lang === 'fr' ? 'Recherche détaillée' : 'Detailed search'}</span>
            </Link>
            <Link
              to="/garages"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <Wrench className="h-4 w-4 text-[#FA3C00]" />
              <span>Garages</span>
            </Link>
            <Link
              to="/vendre"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <PlusCircle className="h-4 w-4 text-[#FA3C00]" />
              <span>{lang === 'fr' ? 'Vendre un véhicule' : 'Sell a vehicle'}</span>
            </Link>
            <Link
              to={user ? '/compte' : '/connexion'}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg bg-[#6D28D9]/20 px-3 py-2.5 text-sm font-bold text-purple-200 hover:bg-[#6D28D9]/30"
            >
              <UserIcon className="h-4 w-4" />
              <span>{user ? (lang === 'fr' ? 'Mon espace' : 'My account') : (lang === 'fr' ? 'Connexion / Inscription' : 'Sign in / Register')}</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
