import {
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Heart,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdviceSection } from '../components/user-space/AdviceSection';
import { ExpensesSection } from '../components/user-space/ExpensesSection';
import { NotificationsSection } from '../components/user-space/NotificationsSection';
import { ParkSection } from '../components/user-space/ParkSection';
import { QuotesSection } from '../components/user-space/QuotesSection';
import { ServicesSection } from '../components/user-space/ServicesSection';
import { WorksSection } from '../components/user-space/WorksSection';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import { WORK_CATEGORIES } from '../lib/userSpace';
import type { Inquiry, SavedSearch, User, Vehicle } from '../types';

export function AccountPage() {
  const { user, setUser, token, meta, setAuthModalOpen, lang, unreadNotificationsCount, logout } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'park';
  const [copiedClientCode, setCopiedClientCode] = useState(false);

  const [favorites, setFavorites] = useState<Vehicle[]>([]);
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [myVehicles, setMyVehicles] = useState<Vehicle[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    title: '',
    price_fcfa: '',
    city: '',
    neighborhood: '',
    description: '',
    status: 'active' as Vehicle['status'],
  });
  const [vehicleSaving, setVehicleSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    whatsapp_number: '',
    city: 'Douala',
    account_type: 'particulier' as User['account_type'],
    company_name: '',
    is_garage: false,
    garage_specialties: [] as string[],
    garage_address: '',
    garage_description: '',
    garage_photo_url: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    if (!token) return;
    apiRequest<{ favorites: Vehicle[] }>('/favorites').then((r) => setFavorites(r.favorites)).catch(() => {});
    apiRequest<{ saved_searches: SavedSearch[] }>('/saved-searches').then((r) => setSearches(r.saved_searches)).catch(() => {});
    apiRequest<{ vehicles: Vehicle[] }>('/my-vehicles').then((r) => setMyVehicles(r.vehicles)).catch(() => {});
    apiRequest<{ inquiries: Inquiry[] }>('/my-inquiries').then((r) => setInquiries(r.inquiries)).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      phone: user.phone || '',
      whatsapp_number: user.whatsapp_number || '',
      city: user.city || 'Douala',
      account_type: user.account_type || 'particulier',
      company_name: user.company_name || '',
      is_garage: Boolean(user.is_garage),
      garage_specialties: user.garage_specialties || [],
      garage_address: user.garage_address || '',
      garage_description: user.garage_description || '',
      garage_photo_url: user.garage_photo_path || '',
    });
  }, [user]);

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
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-5 rounded-md bg-[#FA3C00] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400]"
        >
          {lang === 'fr' ? 'Connexion / Inscription' : 'Sign in / Register'}
        </button>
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

  const startEditVehicle = (v: Vehicle) => {
    setEditingVehicleId(v.id);
    setVehicleForm({
      title: v.title,
      price_fcfa: String(v.price_fcfa),
      city: v.city,
      neighborhood: v.neighborhood || '',
      description: v.description || '',
      status: v.status,
    });
  };

  const saveVehicleEdit = async (e: React.FormEvent, id: number) => {
    e.preventDefault();
    setVehicleSaving(true);
    try {
      const res = await apiRequest<{ vehicle: Vehicle }>(`/vehicles/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: vehicleForm.title,
          price_fcfa: Number(vehicleForm.price_fcfa),
          city: vehicleForm.city,
          neighborhood: vehicleForm.neighborhood || null,
          description: vehicleForm.description || null,
          status: vehicleForm.status,
        }),
      });
      setMyVehicles((prev) => prev.map((v) => (v.id === id ? res.vehicle : v)));
      setEditingVehicleId(null);
    } finally {
      setVehicleSaving(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setProfileSaving(true);
    try {
      const res = await apiRequest<{ user: User }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          phone: profileForm.phone || null,
          whatsapp_number: profileForm.whatsapp_number || null,
          company_name: profileForm.account_type === 'concessionnaire' ? profileForm.company_name || null : null,
        }),
      });
      setUser(res.user);
      setProfileMsg(lang === 'fr' ? 'Profil mis à jour avec succès.' : 'Profile updated successfully.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setProfileSaving(false);
    }
  };

  const statusBadge = (status: Vehicle['status']) => {
    if (status === 'sold') {
      return <span className="rounded bg-red-500/20 px-2 py-0.5 text-[11px] font-bold text-red-400">{lang === 'fr' ? 'Vendu' : 'Sold'}</span>;
    }
    if (status === 'draft') {
      return <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold text-gray-400">{lang === 'fr' ? 'Brouillon' : 'Draft'}</span>;
    }
    return <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-400">{lang === 'fr' ? 'Active' : 'Active'}</span>;
  };

  const inputClass =
    'w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none';

  const copyClientCode = () => {
    if (!user?.client_code) return;
    navigator.clipboard?.writeText(user.client_code);
    setCopiedClientCode(true);
    setTimeout(() => setCopiedClientCode(false), 1800);
  };

  const userSpaceTabs: Array<{ id: string; label: string; icon: typeof ShieldCheck; badge?: number }> = [
    { id: 'park', label: 'Mon Parc', icon: ShieldCheck },
    { id: 'quotes', label: 'Mes Devis', icon: FileText },
    { id: 'works', label: 'Travaux', icon: Wrench },
    { id: 'expenses', label: 'Mes Dépenses', icon: Wallet },
    { id: 'services', label: 'RDV & Inspections', icon: Calendar },
    { id: 'notifications', label: 'Alertes & Notifs', icon: Bell, badge: unreadNotificationsCount },
    { id: 'advice', label: 'Conseils & Code', icon: BookOpen },
  ];

  const marketplaceTabs: Array<{ id: string; label: string; icon: typeof ShieldCheck; badge?: number }> = [
    { id: 'favorites', label: lang === 'fr' ? `Favoris (${favorites.length})` : `Favorites (${favorites.length})`, icon: Heart },
    { id: 'searches', label: lang === 'fr' ? `Recherches (${searches.length})` : `Searches (${searches.length})`, icon: Bookmark },
    { id: 'listings', label: lang === 'fr' ? `Mes annonces (${myVehicles.length})` : `My listings (${myVehicles.length})`, icon: Car },
    { id: 'inquiries', label: lang === 'fr' ? `Messages reçus (${inquiries.length})` : `Inbox (${inquiries.length})`, icon: Mail },
    { id: 'profile', label: lang === 'fr' ? 'Mon profil' : 'Profile', icon: UserIcon },
  ];

  const allTabs = [...userSpaceTabs, ...marketplaceTabs];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Bandeau profil & Code Client */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-sm font-extrabold text-white ring-2 ring-purple-400/30">
            {(user.company_name || user.name)
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0])
              .join('')
              .toUpperCase() || <UserIcon className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">{user.company_name || user.name}</h1>
            <p className="text-xs text-[#9CA3AF]">
              {user.email} • {user.city} • {user.account_type === 'concessionnaire' ? 'Concessionnaire Pro' : 'Particulier'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user.client_code && (
            <div className="flex items-center gap-2 rounded-lg border border-[#6D28D9]/50 bg-[#6D28D9]/15 px-3.5 py-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300">Mon Code Client</p>
                <p className="text-sm font-black tracking-wide text-white">{user.client_code}</p>
              </div>
              <button
                type="button"
                onClick={copyClientCode}
                title="Copier mon code client"
                className="rounded-md bg-[#6D28D9] p-1.5 text-white hover:bg-[#5B21B6]"
              >
                {copiedClientCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-bold text-red-400 transition hover:bg-red-500/20 hover:text-red-300"
          >
            <LogOut className="h-4 w-4" />
            <span>{lang === 'fr' ? 'Déconnexion' : 'Logout'}</span>
          </button>
        </div>
      </div>

      {/* Navigation mobile horizontale */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2 lg:hidden">
        {allTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                active ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-[#9CA3AF]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {'badge' in tab && tab.badge ? (
                <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] text-white">{tab.badge}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        {/* Sidebar desktop */}
        <aside className="hidden space-y-5 lg:block">
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3">
            <p className="px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#9CA3AF]">
              Gestion Automobile
            </p>
            <div className="space-y-1">
              {userSpaceTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchParams({ tab: tab.id })}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'bg-[#FA3C00] text-white'
                        : 'text-gray-300 hover:bg-[#25262E] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {tab.label}
                    </span>
                    {'badge' in tab && tab.badge ? (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          active ? 'bg-white text-[#FA3C00]' : 'bg-[#FA3C00] text-white'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <p className="mt-5 px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#9CA3AF]">
              Marketplace
            </p>
            <div className="space-y-1">
              {marketplaceTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchParams({ tab: tab.id })}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-gray-300 hover:bg-[#25262E] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={logout}
                className="mt-2 flex w-full items-center gap-2.5 rounded-lg border border-red-500/20 px-3 py-2.5 text-left text-xs font-bold text-red-400 transition hover:bg-red-500/15 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
                <span>{lang === 'fr' ? 'Déconnexion' : 'Logout'}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Contenu principal */}
        <main className="min-w-0">
          {activeTab === 'park' && <ParkSection clientCode={user.client_code} />}
          {activeTab === 'quotes' && <QuotesSection />}
          {activeTab === 'works' && <WorksSection />}
          {activeTab === 'expenses' && <ExpensesSection />}
          {activeTab === 'services' && <ServicesSection currentUserId={user.id} />}
          {activeTab === 'notifications' && (
            <NotificationsSection onNavigateTab={(tab) => setSearchParams({ tab })} />
          )}
          {activeTab === 'advice' && <AdviceSection />}

      {activeTab === 'favorites' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {favorites.length === 0 ? (
            <p className="col-span-full text-sm text-[#9CA3AF]">Aucun favori pour le moment.</p>
          ) : (
            favorites.map((v) => <VehicleCard key={v.id} vehicle={v} />)
          )}
        </div>
      )}

      {activeTab === 'searches' && (
        <div className="space-y-3">
          {searches.length === 0 ? (
            <p className="text-sm text-[#9CA3AF]">Aucune recherche sauvegardée.</p>
          ) : (
            searches.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-[#2B2D35] bg-[#1C1D22] p-4">
                <Link
                  to={`/recherche?${new URLSearchParams(s.filters_json).toString()}`}
                  className="text-sm font-bold text-white hover:text-[#FA3C00]"
                >
                  {s.name}
                </Link>
                <button
                  type="button"
                  onClick={() => deleteSearch(s.id)}
                  className="rounded p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'listings' && (
        <div className="space-y-3">
          {myVehicles.length === 0 ? (
            <div className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] p-6 text-center">
              <p className="text-sm text-[#9CA3AF]">Vous n'avez pas encore publié d'annonce.</p>
              <Link to="/vendre" className="mt-3 inline-block rounded-md bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93400]">
                Publier une annonce
              </Link>
            </div>
          ) : (
            myVehicles.map((v) => (
              <div key={v.id} className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/vehicule/${v.id}`} className="font-bold text-white hover:text-[#FA3C00]">
                      {v.title} — <span className="text-[#FA3C00]">{formatFcfa(v.price_fcfa)}</span>
                    </Link>
                    {statusBadge(v.status)}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSoldStatus(v)}
                      className="flex items-center gap-1 rounded border border-[#2B2D35] bg-[#25262E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2F313B]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>
                        {v.status === 'sold'
                          ? lang === 'fr' ? 'Réactiver' : 'Reactivate'
                          : lang === 'fr' ? 'Marquer vendu' : 'Mark as sold'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (editingVehicleId === v.id ? setEditingVehicleId(null) : startEditVehicle(v))}
                      className="rounded p-1.5 text-gray-400 hover:bg-[#25262E] hover:text-white"
                      title={lang === 'fr' ? 'Modifier' : 'Edit'}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteVehicle(v.id)}
                      className="rounded p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                      title={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {editingVehicleId === v.id && (
                  <form onSubmit={(e) => saveVehicleEdit(e, v.id)} className="mt-4 grid gap-3 border-t border-[#2B2D35] pt-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Titre</label>
                      <input
                        type="text"
                        required
                        value={vehicleForm.title}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Prix (FCFA)</label>
                      <input
                        type="number"
                        required
                        min={100000}
                        value={vehicleForm.price_fcfa}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, price_fcfa: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Ville</label>
                      <input
                        type="text"
                        required
                        value={vehicleForm.city}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, city: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Statut</label>
                      <select
                        value={vehicleForm.status}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, status: e.target.value as Vehicle['status'] })}
                        className={inputClass}
                      >
                        <option value="active">Active</option>
                        <option value="sold">Vendu</option>
                        <option value="draft">Brouillon</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Description</label>
                      <textarea
                        rows={2}
                        value={vehicleForm.description}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, description: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="flex gap-2 sm:col-span-2">
                      <button
                        type="submit"
                        disabled={vehicleSaving}
                        className="rounded-md bg-[#FA3C00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
                      >
                        {vehicleSaving ? 'Enregistrement...' : 'Enregistrer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingVehicleId(null)}
                        className="rounded-md border border-[#2B2D35] px-4 py-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-white"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <p className="text-sm text-[#9CA3AF]">
              {lang === 'fr' ? 'Aucun message reçu pour vos annonces.' : 'No inquiries received yet.'}
            </p>
          ) : (
            inquiries.map((inq) => {
              const cleanPhone = inq.sender_phone.replace(/\D+/g, '');
              return (
                <div key={inq.id} className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">{inq.sender_name}</span>
                      <span className="mx-2 text-gray-600">•</span>
                      <a href={`tel:${inq.sender_phone}`} className="text-xs font-semibold text-[#FA3C00] hover:underline">
                        {inq.sender_phone}
                      </a>
                    </div>
                    <span className="text-xs text-[#9CA3AF]">
                      {new Date(inq.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  {inq.vehicle && (
                    <Link
                      to={`/vehicule/${inq.vehicle.id}`}
                      className="mt-1 inline-block text-xs font-semibold text-[#9CA3AF] hover:text-[#FA3C00]"
                    >
                      Annonce : {inq.vehicle.title} ({formatFcfa(inq.vehicle.price_fcfa)})
                    </Link>
                  )}
                  <p className="mt-2 rounded border border-[#2B2D35] bg-[#141519] p-3 text-sm text-gray-200">{inq.message}</p>
                  {cleanPhone && (
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-bold text-emerald-400 hover:underline"
                    >
                      Répondre sur WhatsApp →
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-xl space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6">
          <h2 className="text-lg font-bold text-white">
            {lang === 'fr' ? 'Modifier mes informations' : 'Edit my profile'}
          </h2>

          {profileMsg && <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400">{profileMsg}</div>}
          {profileErr && <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-400">{profileErr}</div>}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Nom complet</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Téléphone</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                placeholder="+237 6XX XX XX XX"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Numéro WhatsApp</label>
              <input
                type="text"
                value={profileForm.whatsapp_number}
                onChange={(e) => setProfileForm({ ...profileForm, whatsapp_number: e.target.value })}
                placeholder="2376XXXXXXXX"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Ville</label>
              <select
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className={inputClass}
              >
                {(meta?.cities.map((c) => c.name) || ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi']).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Type de compte</label>
              <select
                value={profileForm.account_type}
                onChange={(e) => setProfileForm({ ...profileForm, account_type: e.target.value as User['account_type'] })}
                className={inputClass}
              >
                <option value="particulier">Particulier</option>
                <option value="concessionnaire">Concessionnaire</option>
              </select>
            </div>
          </div>

          {profileForm.account_type === 'concessionnaire' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Nom de l'entreprise / garage</label>
              <input
                type="text"
                value={profileForm.company_name}
                onChange={(e) => setProfileForm({ ...profileForm, company_name: e.target.value })}
                className={inputClass}
              />
            </div>
          )}

          <div className="space-y-3 border-t border-[#2B2D35] pt-4">
            <label className="flex items-center gap-2 text-xs font-bold text-white">
              <input
                type="checkbox"
                checked={profileForm.is_garage}
                onChange={(e) => setProfileForm({ ...profileForm, is_garage: e.target.checked })}
              />
              Apparaître dans l’annuaire public des Garages & Spécialistes
            </label>
            {profileForm.is_garage && (
              <div className="space-y-3 rounded-lg border border-[#2B2D35] bg-[#141519] p-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Adresse / Quartier du garage</label>
                  <input
                    type="text"
                    value={profileForm.garage_address}
                    onChange={(e) => setProfileForm({ ...profileForm, garage_address: e.target.value })}
                    placeholder="Ex: Akwa, Rue Castelnau"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Photo du garage (URL)</label>
                  <input
                    type="text"
                    value={profileForm.garage_photo_url}
                    onChange={(e) => setProfileForm({ ...profileForm, garage_photo_url: e.target.value })}
                    placeholder="https://... (photo de votre atelier)"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Spécialités</label>
                  <div className="flex flex-wrap gap-2">
                    {WORK_CATEGORIES.map((w) => {
                      const checked = profileForm.garage_specialties.includes(w.value);
                      return (
                        <label key={w.value} className="flex items-center gap-1.5 text-xs text-gray-300">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...profileForm.garage_specialties, w.value]
                                : profileForm.garage_specialties.filter((s) => s !== w.value);
                              setProfileForm({ ...profileForm, garage_specialties: next });
                            }}
                          />
                          {w.label}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9CA3AF]">Présentation du garage</label>
                  <textarea
                    rows={2}
                    value={profileForm.garage_description}
                    onChange={(e) => setProfileForm({ ...profileForm, garage_description: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="rounded-md bg-[#FA3C00] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
          >
            {profileSaving ? 'Enregistrement...' : 'Enregistrer le profil'}
          </button>
        </form>
      )}
        </main>
      </div>
    </div>
  );
}
