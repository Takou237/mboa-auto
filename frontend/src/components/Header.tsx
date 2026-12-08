import {
  Bell,
  Car,
  CarFront,
  Cog,
  Heart,
  LayoutGrid,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  SlidersHorizontal,
  Star,
  Tag,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Header() {
  const { lang, setLang, user, unreadNotificationsCount, unreadMessagesCount, siteConfig, logout } = useApp();
  const totalBellUnread = unreadNotificationsCount + unreadMessagesCount;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const s = siteConfig?.settings || {};
  const siteName = String(s.site_name || 'MboaAuto');
  const siteSuffix = String(s.site_domain_suffix || '.cm');
  const tagline = lang === 'fr'
    ? String(s.header_tagline_fr || "Le plus grand marché\nautomobile du Cameroun")
    : String(s.header_tagline_en || "Cameroon’s largest\nautomotive marketplace");
  const announcement = lang === 'fr'
    ? String(s.announcement_banner_fr || '')
    : String(s.announcement_banner_en || '');
  const maintenance = Boolean(s.maintenance_mode);

  const profileMenuItems = [
    { label: lang === 'fr' ? 'Aperçu' : 'Overview', to: '/compte?tab=overview', icon: LayoutGrid },
    { label: lang === 'fr' ? 'Messages' : 'Messages', to: '/compte?tab=messages', icon: MessageSquare, badge: unreadMessagesCount },
    { label: lang === 'fr' ? 'Mes recherches' : 'My searches', to: '/compte?tab=searches', icon: Star },
    { label: lang === 'fr' ? 'Parking (Favoris)' : 'Parking (Saved)', to: '/compte?tab=favorites', icon: Heart },
    { label: lang === 'fr' ? 'Demandes de renseignements' : 'Inquiries', to: '/compte?tab=inquiries', icon: Mail },
    { label: lang === 'fr' ? 'Mes annonces' : 'My listings', to: '/compte?tab=listings', icon: Car },
    { label: lang === 'fr' ? 'Ventes directes' : 'Direct sales', to: '/compte?tab=direct-sales', icon: Tag },
    { label: lang === 'fr' ? 'Mes véhicules' : 'My vehicles', to: '/compte?tab=park', icon: CarFront },
    { label: lang === 'fr' ? 'Paramètres' : 'Settings', to: '/compte?tab=profile', icon: Settings },
    { label: lang === 'fr' ? 'Communication' : 'Communication', to: '/compte?tab=notifications', icon: Megaphone, badge: unreadNotificationsCount },
  ];

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2B2D35] bg-[#1C1D22] text-white">
      {(maintenance || announcement) && (
        <div className={`px-3 py-1.5 text-center text-xs font-semibold ${maintenance ? 'bg-amber-600 text-white' : 'bg-[#FA3C00] text-white'}`}>
          {maintenance
            ? (lang === 'fr' ? 'Mode maintenance actif — Certaines opérations peuvent être limitées.' : 'Maintenance mode active.')
            : announcement}
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex shrink-0 items-center gap-2">
            <span className="inline-block h-5 w-2.5 rounded-xs bg-[#FA3C00]" />
            <span className="text-lg font-black tracking-tight text-white sm:text-[22px]">
              {siteName}<span className="text-[#FA3C00]">{siteSuffix}</span>
            </span>
          </Link>
          <span className="hidden whitespace-pre-line text-xs leading-tight text-gray-300 xl:inline-block">
            {tagline}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            to="/pieces-detachees"
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-[#2B2D35] hover:text-white lg:flex"
          >
            <Cog className="h-4 w-4 text-[#FA3C00]" />
            <span>{lang === 'fr' ? 'Pièces détachées' : 'Spare parts'}</span>
          </Link>

          <Link
            to="/garages"
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-[#2B2D35] hover:text-white lg:flex"
          >
            <Wrench className="h-4 w-4 text-[#FA3C00]" />
            <span>Garages</span>
          </Link>

          <Link
            to={user ? '/compte?tab=park' : '/connexion?redirect=%2Fcompte%3Ftab%3Dpark'}
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-[#2B2D35] hover:text-white lg:flex"
          >
            <CarFront className="h-4 w-4 text-[#FA3C00]" />
            <span>{lang === 'fr' ? 'Mon Park' : 'My Park'}</span>
          </Link>

          <Link
            to={user ? '/vendre' : '/connexion?redirect=%2Fvendre'}
            className="hidden items-center gap-1.5 rounded-lg bg-[#FA3C00] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#D93400] lg:flex"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Déposer une annonce' : 'Post listing'}</span>
          </Link>

          <Link
            to={unreadMessagesCount > 0 && unreadNotificationsCount === 0 ? '/compte?tab=messages' : '/compte?tab=notifications'}
            title={lang === 'fr' ? 'Alertes & Notifications' : 'Notifications'}
            className="relative rounded-full p-2 text-gray-300 transition hover:bg-[#2B2D35] hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {totalBellUnread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow">
                {totalBellUnread > 99 ? '99+' : totalBellUnread}
              </span>
            )}
          </Link>

          {user ? (
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                title={`${user.company_name || user.name} — ${lang === 'fr' ? 'Mon espace' : 'My account'}`}
                aria-label={lang === 'fr' ? 'Menu profil' : 'Profile menu'}
                aria-expanded={profileMenuOpen}
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C7D2FE] text-xs font-extrabold tracking-tight text-[#1E1B4B] ring-2 ring-purple-400/30 transition hover:ring-purple-400/70"
              >
                {getInitials(user.company_name || user.name) || <UserIcon className="h-4 w-4" />}
                {unreadMessagesCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow">
                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                  </span>
                )}
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-72 overflow-hidden rounded-xl border border-[#2B2D35] bg-[#18191E] shadow-2xl">
                  <div className="py-1.5">
                    {profileMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          to={item.to}
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium text-gray-200 transition hover:bg-[#23252C] hover:text-white"
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4 shrink-0 text-gray-400" />
                            <span>{item.label}</span>
                          </span>
                          {item.badge ? (
                            <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              {item.badge > 99 ? '99+' : item.badge}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#2B2D35] bg-[#141519] p-4">
                    <p className="text-[11px] text-gray-400">
                      {lang === 'fr' ? 'Connecté en tant que' : 'Signed in as'}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-bold text-white">
                      {user.company_name || user.name}
                    </p>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-purple-500/60 bg-transparent py-2 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>{lang === 'fr' ? 'Déconnexion' : 'Logout'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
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
            className="rounded-md p-2 text-gray-200 transition hover:bg-[#2B2D35] hover:text-white lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {mobileMenuOpen && (
        <nav className="border-t border-[#2B2D35] bg-[#141519] px-4 py-3 lg:hidden">
          <div className="grid gap-1.5">
            <Link
              to="/pieces-detachees"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <Cog className="h-4 w-4 text-[#FA3C00]" />
              <span>{lang === 'fr' ? 'Pièces détachées' : 'Spare parts'}</span>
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
              to={user ? '/compte?tab=park' : '/connexion?redirect=%2Fcompte%3Ftab%3Dpark'}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-200 hover:bg-[#1C1D22] hover:text-white"
            >
              <CarFront className="h-4 w-4 text-[#FA3C00]" />
              <span>{lang === 'fr' ? 'Mon Park' : 'My Park'}</span>
            </Link>
            <Link
              to={user ? '/vendre' : '/connexion?redirect=%2Fvendre'}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg bg-[#FA3C00] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#D93400]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{lang === 'fr' ? 'Déposer une annonce' : 'Post listing'}</span>
            </Link>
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
              to={user ? '/compte?tab=overview' : '/connexion'}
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
