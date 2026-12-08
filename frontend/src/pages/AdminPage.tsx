import {
  BarChart3,
  Car,
  Cog,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  Menu,
  ShieldCheck,
  Sparkles,
  Tags,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminCatalogSection } from '../components/admin/AdminCatalogSection';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { AdminGaragesSection } from '../components/admin/AdminGaragesSection';
import { AdminSiteBuilderSection } from '../components/admin/AdminSiteBuilderSection';
import { AdminSparePartsSection } from '../components/admin/AdminSparePartsSection';
import { AdminUsersSection } from '../components/admin/AdminUsersSection';
import { AdminVehiclesSection } from '../components/admin/AdminVehiclesSection';
import { adminRequest, clearAdminToken, getAdminToken, setAdminToken } from '../lib/adminApi';
import type { User } from '../types';

type AdminTab = 'dashboard' | 'site-cms' | 'users' | 'vehicles' | 'spare-parts' | 'garages' | 'catalog';

export function AdminPage() {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getAdminToken()));
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    adminRequest<{ user: User }>('/admin/me')
      .then((res) => {
        if (res.user?.is_admin) {
          setAdminUser(res.user);
        } else {
          clearAdminToken();
        }
      })
      .catch(() => {
        clearAdminToken();
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      const res = await adminRequest<{ user: User; token: string }>('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAdminToken(res.token);
      setAdminUser(res.user);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Échec de connexion administrateur.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    try {
      await adminRequest('/admin/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAdminToken();
    setAdminUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D0E12] text-xs text-gray-400">
        Vérification de la session administrateur...
      </div>
    );
  }

  // Interface de connexion dédiée au Back-Office
  if (!adminUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0E12] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#2B2D35] bg-[#16171C] p-7 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FA3C00]/15 text-[#FA3C00] ring-1 ring-[#FA3C00]/30">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FA3C00]">Espace Sécurisé</p>
              <h1 className="text-xl font-black text-white">MboaAuto Back-Office</h1>
            </div>
          </div>

          <p className="mb-5 text-xs leading-relaxed text-gray-400">
            Connectez-vous avec votre compte administrateur pour gérer la plateforme, les utilisateurs, les annonces et le CMS dynamique.
          </p>

          {loginError && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-300">Email administrateur</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@mboaauto.cm"
                  className="w-full rounded-lg border border-[#2B2D35] bg-[#0F1014] py-2.5 pl-9 pr-3 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-300">Mot de passe</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#2B2D35] bg-[#0F1014] py-2.5 pl-9 pr-3 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#FA3C00] py-2.5 text-xs font-bold text-white transition hover:bg-[#e03600] disabled:opacity-50"
            >
              {submitting ? 'Connexion en cours...' : 'Accéder au Back-Office'}
            </button>
          </form>

          <div className="mt-6 border-t border-[#2B2D35] pt-4 text-center">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 transition hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Aller sur le site client MboaAuto.cm</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: BarChart3 },
    { id: 'site-cms', label: 'Site Dynamique (CMS)', icon: Sparkles },
    { id: 'users', label: 'Utilisateurs & Garages', icon: Users },
    { id: 'vehicles', label: 'Annonces Véhicules', icon: Car },
    { id: 'spare-parts', label: 'Pièces détachées', icon: Cog },
    { id: 'garages', label: 'RDV & Inspections', icon: Wrench },
    { id: 'catalog', label: 'Marques & Conseils', icon: Tags },
  ];

  const activeNavItem = navItems.find((item) => item.id === activeTab) || navItems[0];

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  // Espace Back-Office autonome (sans Header/Footer client)
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0D0E12] text-gray-100">
      <header className="sticky top-0 z-40 border-b border-[#2B2D35] bg-[#16171C]">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu admin"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2B2D35] bg-[#0F1014] text-gray-200 transition hover:border-[#FA3C00] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FA3C00]/15 text-[#FA3C00]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                MboaAuto <span className="text-[#FA3C00]">Admin</span>
              </h1>
              <p className="truncate text-[11px] text-gray-400 lg:hidden">{activeNavItem.label}</p>
              <p className="hidden truncate text-[11px] text-gray-400 lg:block">
                {adminUser.name} · {adminUser.email}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              title="Site public"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#0F1014] px-2.5 py-1.5 text-xs font-bold text-gray-200 transition hover:border-[#FA3C00] sm:px-3"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#FA3C00]" />
              <span className="hidden sm:inline">Site public</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              title="Déconnexion"
              className="hidden items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-500/20 lg:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tiroir de navigation mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[#2B2D35] bg-[#16171C] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#2B2D35] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FA3C00]/15 text-[#FA3C00]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span className="text-sm font-black text-white">
                  MboaAuto <span className="text-[#FA3C00]">Admin</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-[#23252C] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-[#2B2D35] bg-[#0F1014] p-3">
              <p className="truncate text-xs font-bold text-white">{adminUser.name}</p>
              <p className="truncate text-[11px] text-gray-400">{adminUser.email}</p>
            </div>

            <nav className="flex-1 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'bg-[#FA3C00] text-white shadow-sm'
                        : 'text-gray-300 hover:bg-[#23252C] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-bold text-red-300 transition hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-[250px_1fr]">
        <aside className="hidden rounded-2xl border border-[#2B2D35] bg-[#16171C] p-2.5 lg:sticky lg:top-20 lg:block lg:h-fit lg:space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition lg:w-full lg:gap-2.5 lg:px-3.5 lg:py-2.5 ${
                  active
                    ? 'bg-[#FA3C00] text-white shadow-sm'
                    : 'text-gray-300 hover:bg-[#23252C] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="min-w-0">
          {activeTab === 'dashboard' && <AdminDashboard />}
          {activeTab === 'site-cms' && <AdminSiteBuilderSection />}
          {activeTab === 'users' && <AdminUsersSection currentAdminId={adminUser.id} />}
          {activeTab === 'vehicles' && <AdminVehiclesSection />}
          {activeTab === 'spare-parts' && <AdminSparePartsSection />}
          {activeTab === 'garages' && <AdminGaragesSection />}
          {activeTab === 'catalog' && <AdminCatalogSection />}
        </main>
      </div>
    </div>
  );
}
