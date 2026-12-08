import { ArrowLeft, Car, Cog } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import type { SparePart, Vehicle } from '../types';

export function BrandOffersPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, meta } = useApp();

  const brand = meta?.brands.find(
    (b) => b.slug === slug || String(b.id) === slug,
  );

  const [tab, setTab] = useState<'all' | 'vehicles' | 'parts'>('all');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [parts, setParts] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!brand) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    Promise.all([
      apiRequest<{ data: Vehicle[] }>(`/vehicles?brand_id=${brand.id}&per_page=24`).catch(() => ({ data: [] })),
      apiRequest<{ data: SparePart[] }>(`/spare-parts?compatible_brand=${encodeURIComponent(brand.name)}&per_page=24`).catch(() => ({ data: [] })),
    ]).then(([vRes, pRes]) => {
      if (cancelled) return;
      setVehicles(vRes.data || []);
      setParts(pRes.data || []);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [brand]);

  if (!meta) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center text-sm text-gray-400">
        {lang === 'fr' ? 'Chargement...' : 'Loading...'}
      </div>
    );
  }

  if (!brand) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center">
        <p className="text-lg font-bold text-white">
          {lang === 'fr' ? 'Marque introuvable.' : 'Brand not found.'}
        </p>
        <Link
          to="/marques"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'fr' ? 'Voir toutes les marques' : 'View all brands'}</span>
        </Link>
      </div>
    );
  }

  const totalOffers = vehicles.length + parts.length;
  const showVehicles = tab === 'all' || tab === 'vehicles';
  const showParts = tab === 'all' || tab === 'parts';

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/marques"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-[#FA3C00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Toutes les marques (A-Z)' : 'All brands (A-Z)'}</span>
          </Link>

          <div className="flex items-center gap-3.5">
            <BrandLogo slug={brand.slug} name={brand.name} size="md" />
            <div>
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                {brand.name}
              </h1>
              <p className="text-xs text-gray-400 sm:text-sm">
                {loading
                  ? (lang === 'fr' ? 'Chargement des offres...' : 'Loading offers...')
                  : (lang === 'fr'
                      ? `${totalOffers} offre(s) : ${vehicles.length} véhicule(s) et ${parts.length} pièce(s) détachée(s)`
                      : `${totalOffers} offer(s): ${vehicles.length} vehicle(s) and ${parts.length} spare part(s)`)}
              </p>
            </div>
          </div>
        </div>

        {/* Onglets Auto / Pièces détachées */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === 'all' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:text-white'
            }`}
          >
            {lang === 'fr' ? `Tout (${totalOffers})` : `All (${totalOffers})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('vehicles')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === 'vehicles' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:text-white'
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? `Véhicules (${vehicles.length})` : `Vehicles (${vehicles.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('parts')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === 'parts' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300 hover:text-white'
            }`}
          >
            <Cog className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? `Pièces détachées (${parts.length})` : `Spare parts (${parts.length})`}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-12 text-center text-sm text-gray-400">
          {lang === 'fr' ? 'Chargement des annonces...' : 'Loading listings...'}
        </div>
      ) : totalOffers === 0 ? (
        <div className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-12 text-center">
          <p className="text-sm text-gray-400">
            {lang === 'fr'
              ? `Aucune annonce auto ou pièce détachée disponible pour ${brand.name} pour le moment.`
              : `No vehicle or spare part listings available for ${brand.name} yet.`}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {showVehicles && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Car className="h-5 w-5 text-[#FA3C00]" />
                  <span>{lang === 'fr' ? `Véhicules ${brand.name}` : `${brand.name} Vehicles`} ({vehicles.length})</span>
                </h2>
                {vehicles.length > 0 && (
                  <Link
                    to={`/recherche?brand_id=${brand.id}`}
                    className="text-xs font-bold text-[#FA3C00] hover:underline"
                  >
                    {lang === 'fr' ? 'Filtrer dans la recherche' : 'Filter in search'}
                  </Link>
                )}
              </div>

              {vehicles.length === 0 ? (
                <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">
                  {lang === 'fr' ? 'Aucun véhicule pour cette marque.' : 'No vehicles for this brand.'}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {vehicles.map((v) => (
                    <VehicleCard key={v.id} vehicle={v} />
                  ))}
                </div>
              )}
            </section>
          )}

          {showParts && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Cog className="h-5 w-5 text-[#FA3C00]" />
                  <span>{lang === 'fr' ? `Pièces détachées ${brand.name}` : `${brand.name} Spare Parts`} ({parts.length})</span>
                </h2>
                {parts.length > 0 && (
                  <Link
                    to={`/pieces-detachees?compatible_brand=${encodeURIComponent(brand.name)}`}
                    className="text-xs font-bold text-[#FA3C00] hover:underline"
                  >
                    {lang === 'fr' ? 'Voir dans Pièces détachées' : 'View in Spare parts'}
                  </Link>
                )}
              </div>

              {parts.length === 0 ? (
                <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">
                  {lang === 'fr' ? 'Aucune pièce détachée compatible trouvée pour cette marque.' : 'No compatible spare parts found for this brand.'}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {parts.map((part) => (
                    <Link
                      key={part.id}
                      to={`/pieces-detachees/${part.id}`}
                      className="group flex flex-col overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22] transition hover:border-[#FA3C00]"
                    >
                      <div className="relative h-40 overflow-hidden bg-[#131418]">
                        {part.image_url ? (
                          <img
                            src={part.image_url}
                            alt={part.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-gray-500">
                            <Cog className="h-10 w-10" />
                          </div>
                        )}
                        <span className="absolute left-2.5 top-2.5 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {part.condition === 'neuf' ? (lang === 'fr' ? 'Neuf' : 'New') : part.condition === 'reconditionne' ? (lang === 'fr' ? 'Reconditionné' : 'Refurbished') : (lang === 'fr' ? 'Occasion' : 'Used')}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <h3 className="line-clamp-2 text-sm font-bold text-white group-hover:text-[#FA3C00]">
                            {part.title}
                          </h3>
                          <p className="mt-1 text-xs text-gray-400">
                            {part.manufacturer || part.part_type} · {part.city}
                          </p>
                        </div>
                        <p className="mt-3 text-base font-black text-[#FA3C00]">
                          {formatFcfa(part.price_fcfa)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
