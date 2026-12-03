import { Heart, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { MetaFilters, Vehicle } from '../../types';
import { VehicleCard } from '../VehicleCard';

interface ParkingSectionProps {
  favorites: Vehicle[];
  meta: MetaFilters | null;
}

export function ParkingSection({ favorites, meta }: ParkingSectionProps) {
  const navigate = useNavigate();
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [selectedModelName, setSelectedModelName] = useState<string>('');

  const brands = meta?.brands || [];
  const activeBrand = brands.find((b) => String(b.id) === selectedBrandId);
  const models = activeBrand?.car_models || [];

  const handleEvaluate = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (activeBrand) params.set('brand_name', activeBrand.name);
    if (selectedModelName) params.set('model_name', selectedModelName);
    navigate(`/vendre${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="space-y-6">
      {/* Bloc Parking / Favoris */}
      <div className="rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-10">
        {favorites.length === 0 ? (
          <div className="mx-auto max-w-md py-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
              <Search className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-white">Aucun véhicule stationné pour le moment</h2>
            <p className="mt-2 inline-flex flex-wrap items-center justify-center gap-1 text-xs text-gray-400">
              <span>Cliquez sur l’icône</span>
              <Heart className="inline h-3.5 w-3.5 fill-gray-400 text-gray-400" />
              <span>pour enregistrer et comparer vos véhicules préférés.</span>
            </p>
            <div className="mt-6">
              <Link
                to="/recherche"
                className="inline-block rounded-lg bg-[#FA3C00] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#e03600]"
              >
                Rechercher maintenant
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                Ma place de parking ({favorites.length})
              </h2>
              <Link to="/recherche" className="text-xs font-bold text-[#FA3C00] hover:underline">
                Rechercher d’autres véhicules
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favorites.map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bloc Combien vaut votre voiture ? */}
      <div className="grid items-center gap-6 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-8 lg:grid-cols-[320px_1fr]">
        <div>
          <h2 className="text-xl font-extrabold text-white">Combien vaut votre voiture ?</h2>
          <p className="mt-1 text-xs text-gray-400">
            Estimation gratuite de votre véhicule — rapide et sans engagement
          </p>

          <form onSubmit={handleEvaluate} className="mt-5 space-y-3">
            <select
              value={selectedBrandId}
              onChange={(e) => {
                setSelectedBrandId(e.target.value);
                setSelectedModelName('');
              }}
              className="w-full rounded-lg border border-[#353742] bg-[#1B1C22] px-3.5 py-2.5 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
            >
              <option value="">Sélectionner la marque</option>
              {brands.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={selectedModelName}
              onChange={(e) => setSelectedModelName(e.target.value)}
              disabled={!selectedBrandId}
              className="w-full rounded-lg border border-[#353742] bg-[#1B1C22] px-3.5 py-2.5 text-xs text-white focus:border-[#FA3C00] focus:outline-none disabled:opacity-50"
            >
              <option value="">Sélectionner le modèle</option>
              {models.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#7C3AED] py-2.5 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
            >
              Évaluez gratuitement dès maintenant
            </button>
          </form>
        </div>

        {/* Illustration vectorielle voiture orange */}
        <div className="hidden justify-center sm:flex">
          <svg viewBox="0 0 380 180" className="h-44 w-full max-w-sm" fill="none" aria-hidden="true">
            <ellipse cx="190" cy="156" rx="150" ry="12" fill="#0B0C0F" />
            <path
              d="M62 128 C66 105 92 84 134 80 L216 80 C252 80 284 98 304 114 L322 122 C332 126 334 138 326 144 L58 144 C52 140 54 132 62 128 Z"
              fill="#FA3C00"
            />
            <path
              d="M118 86 L208 86 C236 86 258 98 274 110 L96 110 C104 97 110 90 118 86 Z"
              fill="#DCE8F5"
            />
            <circle cx="114" cy="144" r="22" fill="#23252C" stroke="#9CA3AF" strokeWidth="4" />
            <circle cx="114" cy="144" r="9" fill="#9CA3AF" />
            <circle cx="272" cy="144" r="22" fill="#23252C" stroke="#9CA3AF" strokeWidth="4" />
            <circle cx="272" cy="144" r="9" fill="#9CA3AF" />
          </svg>
        </div>
      </div>
    </div>
  );
}
