import {
  BookOpen,
  Car,
  CarFront,
  Check,
  ChevronRight,
  ClipboardCheck,
  Copy,
  FileText,
  Heart,
  LayoutGrid,
  LogOut,
  Mail,
  Megaphone,
  MessageSquare,
  Settings,
  Star,
  Tag,
  User as UserIcon,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdviceSection } from '../components/user-space/AdviceSection';
import { DirectSalesSection, type DirectSaleAppointment } from '../components/user-space/DirectSalesSection';
import { ExpensesSection } from '../components/user-space/ExpensesSection';
import { InquiriesSection } from '../components/user-space/InquiriesSection';
import { ListingsSection } from '../components/user-space/ListingsSection';
import { MessagesSection } from '../components/user-space/MessagesSection';
import { MyGaragesSection } from '../components/user-space/MyGaragesSection';
import { NotificationsSection } from '../components/user-space/NotificationsSection';
import { OverviewSection } from '../components/user-space/OverviewSection';
import { ParkSection } from '../components/user-space/ParkSection';
import { ParkingSection } from '../components/user-space/ParkingSection';
import { QuotesSection } from '../components/user-space/QuotesSection';
import { SearchesSection } from '../components/user-space/SearchesSection';
import { ServicesSection } from '../components/user-space/ServicesSection';
import { SettingsSection } from '../components/user-space/SettingsSection';
import { WorksSection } from '../components/user-space/WorksSection';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Garage, Inquiry, ParkVehicle, SavedSearch, Vehicle } from '../types';

export function AccountPage() {
  const { user, setUser, token, meta, lang, unreadNotificationsCount, unreadMessagesCount, logout } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const [copiedClientCode, setCopiedClientCode] = useState(false);

  const [favorites, setFavorites] = useState<Vehicle[]>([]);
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [myVehicles, setMyVehicles] = useState<Vehicle[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [appointments, setAppointments] = useState<DirectSaleAppointment[]>([]);
  const [myGarages, setMyGarages] = useState<Garage[]>([]);

  const loadMyGarages = () => {
    apiRequest<{ garages: Garage[] }>('/my-garages')
      .then((r) => setMyGarages(r.garages || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (!token) return;
    apiRequest<{ favorites: Vehicle[] }>('/favorites').then((r) => setFavorites(r.favorites)).catch(() => {});
    apiRequest<{ saved_searches: SavedSearch[] }>('/saved-searches').then((r) => setSearches(r.saved_searches)).catch(() => {});
    apiRequest<{ vehicles: Vehicle[] }>('/my-vehicles').then((r) => setMyVehicles(r.vehicles)).catch(() => {});
    apiRequest<{ inquiries: Inquiry[] }>('/my-inquiries').then((r) => setInquiries(r.inquiries)).catch(() => {});
    apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles').then((r) => setParkVehicles(r.vehicles || [])).catch(() => {});
    apiRequest<{ appointments: DirectSaleAppointment[] }>('/appointments').then((r) => setAppointments(r.appointments || [])).catch(() => {});
    loadMyGarages();
  }, [token]);

  if (!token || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-white">
          {lang === 'fr' ? 'Accédez à votre espace MboaAuto.cm' : 'Sign in to MboaAuto.cm'}
        </h1>
        <p className="mt-2 text-sm text-[#9CA3AF]">
          {lang === 'fr'
            ? 'Retrouvez vos véhicules favoris, vos recherches sauvegardées et vos annonces.'
            : 'Access your saved favorites, searches and listings.'}
        </p>
        <Link
          to={`/connexion?redirect=${encodeURIComponent(`/compte${window.location.search}`)}`}
          className="mt-5 inline-block rounded-md bg-[#FA3C00] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400]"
        >
          {lang === 'fr' ? 'Connexion / Inscription' : 'Sign in / Register'}
        </Link>
      </div>
    );
  }

  const deleteSearch = async (id: number) => {
    await apiRequest(`/saved-searches/${id}`, { method: 'DELETE' });
    setSearches((prev) => prev.filter((s) => s.id !== id));
  };

  const deleteVehicle = async (id: number) => {
    await apiRequest(`/vehicles/${id}`, { method: 'DELETE' });
    setMyVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  const toggleSoldStatus = async (vehicle: Vehicle) => {
    const nextStatus: Vehicle['status'] = vehicle.status === 'sold' ? 'active' : 'sold';
    const res = await apiRequest<{ vehicle: Vehicle }>(`/vehicles/${vehicle.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    setMyVehicles((prev) => prev.map((v) => (v.id === vehicle.id ? res.vehicle : v)));
  };

  const copyClientCode = () => {
    if (!user?.client_code) return;
    navigator.clipboard?.writeText(user.client_code);
    setCopiedClientCode(true);
    setTimeout(() => setCopiedClientCode(false), 1800);
  };

  type SidebarItem = {
    id: string;
    label: string;
    icon: typeof LayoutGrid;
    badge?: number;
    to?: string;
  };

  const activeDirectSalesCount = appointments.filter(
    (a) => a.status !== 'cancelled' && a.specialty.toLowerCase().startsWith('vente directe')
  ).length;

  const sidebarGroups: Array<{ title?: string; items: SidebarItem[] }> = [
    {
      items: [
        { id: 'overview', label: 'Aperçu', icon: LayoutGrid },
        { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessagesCount || undefined },
      ],
    },
    {
      title: 'Acheter',
      items: [
        { id: 'searches', label: 'Mes recherches', icon: Star },
        { id: 'favorites', label: 'Parking', icon: Heart },
        { id: 'inquiries', label: 'Demandes de renseignements', icon: Mail },
      ],
    },
    {
      title: 'Vendre',
      items: [
        { id: 'listings', label: 'Mes annonces', icon: Car },
        { id: 'direct-sales', label: 'Ventes directes', icon: Tag, badge: activeDirectSalesCount || undefined },
      ],
    },
    {
      title: 'Mon Profil',
      items: [
        { id: 'park', label: 'Mes véhicules', icon: CarFront },
        ...(myGarages.length > 0 || activeTab === 'my-garages'
          ? [{ id: 'my-garages', label: 'Mes garages', icon: Wrench, badge: myGarages.length || undefined }]
          : []),
        { id: 'profile', label: 'Paramètres', icon: Settings },
        { id: 'notifications', label: 'Communication', icon: Megaphone, badge: unreadNotificationsCount },
      ],
    },
    {
      title: 'Atelier & Suivi',
      items: [
        { id: 'quotes', label: 'Mes Devis', icon: FileText },
        { id: 'works', label: 'Travaux', icon: Wrench },
        { id: 'expenses', label: 'Mes Dépenses', icon: Wallet },
        { id: 'services', label: 'Inspections', icon: ClipboardCheck },
        { id: 'advice', label: 'Conseils & Code', icon: BookOpen },
      ],
    },
  ];

  const allTabs = sidebarGroups.flatMap((g) => g.items).filter((item) => !item.to);
  const breadcrumbOverrides: Record<string, string> = {
    favorites: 'Ma place de parking',
    inquiries: 'Mes demandes',
    searches: 'Mes recherches',
    messages: 'Messages',
    'direct-sales': 'Ventes directes',
    notifications: 'Communication',
    profile: 'Paramètres',
  };
  const currentTabLabel = breadcrumbOverrides[activeTab] || allTabs.find((t) => t.id === activeTab)?.label || 'Aperçu';
  const initials = (user.company_name || user.name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      {/* Fil d'Ariane façon mobile.de */}
      <nav className="mb-5 flex items-center gap-2 text-xs text-gray-400">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'overview' })}
          className="hover:text-white"
        >
          Mon MboaAuto
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-gray-600" />
        <span className="font-medium text-gray-200">{currentTabLabel}</span>
      </nav>

      {/* Navigation mobile horizontale */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2 lg:hidden">
        {allTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id + tab.label}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                active ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#16171C] text-[#9CA3AF]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.badge ? (
                <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] text-white">{tab.badge}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Sidebar desktop façon mobile.de */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-4">
            {/* Carte profil en haut de la sidebar */}
            <div className="flex items-center gap-3.5 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#C7D2FE] text-sm font-extrabold text-[#1E1B4B]">
                {initials || <UserIcon className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{user.name}</p>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'profile' })}
                  className="text-xs font-medium text-gray-300 underline decoration-gray-500 underline-offset-2 hover:text-white"
                >
                  Modifier
                </button>
              </div>
            </div>

            {user.client_code && (
              <div className="mb-3 flex items-center justify-between rounded-lg border border-[#2B2D35] bg-[#111215] px-3 py-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Code Client</p>
                  <p className="text-xs font-black tracking-wide text-white">{user.client_code}</p>
                </div>
                <button
                  type="button"
                  onClick={copyClientCode}
                  title="Copier mon code client"
                  className="rounded-md bg-[#23252C] p-1.5 text-gray-300 hover:bg-[#2B2D35] hover:text-white"
                >
                  {copiedClientCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}

            <div className="divide-y divide-[#2B2D35]">
              {sidebarGroups.map((group, idx) => (
                <div key={group.title || idx} className={idx === 0 ? 'pb-3' : 'py-3'}>
                  {group.title && (
                    <p className="mb-1.5 px-3 text-[11px] font-medium text-gray-400">
                      {group.title}
                    </p>
                  )}
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      if (item.to) {
                        return (
                          <Link
                            key={item.id + item.label}
                            to={item.to}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-gray-200 transition hover:bg-[#23252C] hover:text-white"
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="h-4 w-4 text-gray-400" />
                              {item.label}
                            </span>
                          </Link>
                        );
                      }
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id + item.label}
                          type="button"
                          onClick={() => setSearchParams({ tab: item.id })}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                            active
                              ? 'bg-[#23252C] font-bold text-white'
                              : 'font-medium text-gray-300 hover:bg-[#1E2027] hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-gray-400'}`} />
                            {item.label}
                          </span>
                          {item.badge ? (
                            <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#2B2D35] pt-3">
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-500/50 py-2 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{lang === 'fr' ? 'Déconnexion' : 'Logout'}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Contenu principal */}
        <main className="min-w-0">
          {activeTab === 'overview' && (
            <OverviewSection
              user={user}
              searchesCount={searches.length}
              favoritesCount={favorites.length}
              inquiriesCount={inquiries.length}
              parkVehicles={parkVehicles}
              onSelectTab={(tab) => setSearchParams({ tab })}
            />
          )}
          {activeTab === 'messages' && (
            <MessagesSection
              inquiries={inquiries}
              onInquiryRead={(id) =>
                setInquiries((prev) =>
                  prev.map((inq) =>
                    inq.id === id ? { ...inq, read_at: new Date().toISOString() } : inq
                  )
                )
              }
            />
          )}
          {activeTab === 'park' && <ParkSection clientCode={user.client_code} />}
          {activeTab === 'my-garages' && (
            <MyGaragesSection
              garages={myGarages}
              currentUserId={user.id}
              onRefresh={loadMyGarages}
              onOpenQuotes={() => setSearchParams({ tab: 'quotes' })}
            />
          )}
          {activeTab === 'quotes' && <QuotesSection hasGarage={myGarages.length > 0} />}
          {activeTab === 'works' && <WorksSection />}
          {activeTab === 'expenses' && <ExpensesSection />}
          {activeTab === 'services' && <ServicesSection currentUserId={user.id} />}
          {activeTab === 'notifications' && (
            <NotificationsSection onNavigateTab={(tab) => setSearchParams({ tab })} />
          )}
          {activeTab === 'advice' && <AdviceSection />}

          {activeTab === 'favorites' && <ParkingSection favorites={favorites} meta={meta} />}

          {activeTab === 'searches' && <SearchesSection searches={searches} onDeleteSearch={deleteSearch} />}

          {activeTab === 'listings' && (
            <ListingsSection
              vehicles={myVehicles}
              onToggleSold={toggleSoldStatus}
              onDelete={deleteVehicle}
            />
          )}

          {activeTab === 'direct-sales' && (
            <DirectSalesSection
              appointments={appointments}
              onCancelled={(id) =>
                setAppointments((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
                )
              }
            />
          )}

      {activeTab === 'inquiries' && <InquiriesSection inquiries={inquiries} />}

      {(activeTab === 'profile' || activeTab === 'settings') && (
        <SettingsSection
          user={user}
          meta={meta}
          onUserUpdated={setUser}
          onAccountDeleted={logout}
          onNavigateTab={(tab) => setSearchParams({ tab })}
        />
      )}
        </main>
      </div>
    </div>
  );
}
