import { Bell, Heart, LogOut, PlusCircle, Star, User as UserIcon, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Header() {
  const { lang, setLang, user, logout, favoriteIds, unreadNotificationsCount } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-[#2B2D35] bg-[#1C1D22] text-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="inline-block h-5 w-2.5 rounded-xs bg-[#FA3C00]" />
            <span className="text-[22px] font-black tracking-tight text-white">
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
            className="relative rounded-md p-2 text-gray-300 hover:bg-[#2B2D35] hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FA3C00] px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </Link>

          <Link
            to="/compte?tab=searches"
            title={lang === 'fr' ? 'Mes recherches' : 'Saved searches'}
            className="rounded-md p-2 text-gray-300 hover:bg-[#2B2D35] hover:text-white"
          >
            <Star className="h-4 w-4" />
          </Link>

          <Link
            to="/compte?tab=favorites"
            title={lang === 'fr' ? 'Favoris' : 'Favorites'}
            className="relative rounded-md p-2 text-gray-300 hover:bg-[#2B2D35] hover:text-white"
          >
            <Heart className="h-4 w-4" />
            {favoriteIds.length > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FA3C00] px-1 text-[10px] font-bold text-white">
                {favoriteIds.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/compte"
                className="flex items-center gap-1.5 rounded-md bg-[#6D28D9] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#5B21B6]"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="max-w-24 truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                title={lang === 'fr' ? 'Déconnexion' : 'Logout'}
                className="rounded-md p-1.5 text-gray-400 hover:bg-[#2B2D35] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/connexion"
              className="rounded-md bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5B21B6]"
            >
              {lang === 'fr' ? 'Connexion' : 'Sign in'}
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
        </div>
      </div>
    </header>
  );
}
