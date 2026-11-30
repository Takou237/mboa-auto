import { Bookmark, Car, Heart, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import type { SavedSearch, Vehicle } from '../types';

export function AccountPage() {
  const { user, token, setAuthModalOpen, lang } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'favorites';

  const [favorites, setFavorites] = useState<Vehicle[]>([]);
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [myVehicles, setMyVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ favorites: Vehicle[] }>('/favorites').then((r) => setFavorites(r.favorites)).catch(() => {});
    apiRequest<{ saved_searches: SavedSearch[] }>('/saved-searches').then((r) => setSearches(r.saved_searches)).catch(() => {});
    apiRequest<{ vehicles: Vehicle[] }>('/my-vehicles').then((r) => setMyVehicles(r.vehicles)).catch(() => {});
  }, [token]);

  if (!token || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-[#191919]">
          {lang === 'fr' ? 'Accédez à votre espace MboaAuto.cm' : 'Sign in to MboaAuto.cm'}
        </h1>
        <p className="mt-2 text-sm text-[#5C626B]">
          {lang === 'fr'
            ? 'Retrouvez vos véhicules favoris, vos recherches sauvegardées et vos annonces.'
            : 'Access your saved favorites, searches and listings.'}
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-5 rounded-md bg-[#FA3C00] px-6 py-2.5 text-sm font-bold text-white"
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
        <h1 className="text-xl font-extrabold text-[#191919]">{user.company_name || user.name}</h1>
        <p className="text-xs text-[#5C626B]">
          {user.email} • {user.city} • {user.account_type === 'concessionnaire' ? 'Concessionnaire Pro' : 'Particulier'}
        </p>
      </div>

      <div className="mb-6 flex gap-2 border-b border-gray-200">
        {[
          { id: 'favorites', label: lang === 'fr' ? `Favoris (${favorites.length})` : `Favorites (${favorites.length})`, icon: Heart },
          { id: 'searches', label: lang === 'fr' ? `Recherches (${searches.length})` : `Searches (${searches.length})`, icon: Bookmark },
          { id: 'listings', label: lang === 'fr' ? `Mes annonces (${myVehicles.length})` : `My listings (${myVehicles.length})`, icon: Car },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold ${
                active ? 'border-[#FA3C00] text-[#FA3C00]' : 'border-transparent text-[#5C626B]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'favorites' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {favorites.length === 0 ? (
            <p className="col-span-full text-sm text-[#5C626B]">Aucun favori pour le moment.</p>
          ) : (
            favorites.map((v) => <VehicleCard key={v.id} vehicle={v} />)
          )}
        </div>
      )}

      {activeTab === 'searches' && (
        <div className="space-y-3">
          {searches.length === 0 ? (
            <p className="text-sm text-[#5C626B]">Aucune recherche sauvegardée.</p>
          ) : (
            searches.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
                <Link
                  to={`/recherche?${new URLSearchParams(s.filters_json).toString()}`}
                  className="text-sm font-bold text-[#191919] hover:text-[#FA3C00]"
                >
                  {s.name}
                </Link>
                <button
                  type="button"
                  onClick={() => deleteSearch(s.id)}
                  className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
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
            <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
              <p className="text-sm text-[#5C626B]">Vous n'avez pas encore publié d'annonce.</p>
              <Link to="/vendre" className="mt-3 inline-block rounded-md bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white">
                Publier une annonce
              </Link>
            </div>
          ) : (
            myVehicles.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
                <Link to={`/vehicule/${v.id}`} className="font-bold text-[#191919] hover:text-[#FA3C00]">
                  {v.title} — <span className="text-[#FA3C00]">{formatFcfa(v.price_fcfa)}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => deleteVehicle(v.id)}
                  className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
