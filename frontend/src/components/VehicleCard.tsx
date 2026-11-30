import { Calendar, Fuel, Gauge, Heart, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatFcfa, formatKm, getFuelLabel, getPriceRatingInfo, getTransmissionLabel } from '../lib/format';
import type { Vehicle } from '../types';

interface VehicleCardProps {
  vehicle: Vehicle;
  layout?: 'grid' | 'row';
}

export function VehicleCard({ vehicle, layout = 'grid' }: VehicleCardProps) {
  const { lang, favoriteIds, toggleFavorite } = useApp();
  const isFav = favoriteIds.includes(vehicle.id);
  const rating = getPriceRatingInfo(vehicle.price_rating, lang);
  const coverImage =
    vehicle.images?.[0]?.path ||
    'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80';

  const handleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite(vehicle.id);
  };

  if (layout === 'row') {
    return (
      <Link
        to={`/vehicule/${vehicle.id}`}
        className="group flex flex-col overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22] transition hover:border-[#FA3C00] sm:flex-row"
      >
        <div className="relative h-52 w-full shrink-0 overflow-hidden bg-[#131418] sm:h-auto sm:w-72">
          <img
            src={coverImage}
            alt={vehicle.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          {vehicle.is_featured && (
            <span className="absolute left-2.5 top-2.5 rounded bg-[#FA3C00] px-2 py-0.5 text-[11px] font-bold uppercase text-white">
              {lang === 'fr' ? 'À la une' : 'Featured'}
            </span>
          )}
          <button
            type="button"
            onClick={handleFav}
            aria-label="Favori"
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C1D22]/90 text-gray-200 transition hover:bg-[#1C1D22]"
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-[#FA3C00] text-[#FA3C00]' : ''}`} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-base font-bold text-white group-hover:text-[#FA3C00] sm:text-lg">
                {vehicle.title}
              </h3>
              <div className="text-right">
                <p className="text-lg font-extrabold text-white sm:text-xl">
                  {formatFcfa(vehicle.price_fcfa)}
                </p>
                <span className={`mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${rating.bg}`}>
                  {rating.label}
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-gray-300 sm:grid-cols-4">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                {vehicle.year}
              </span>
              <span className="flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-gray-400" />
                {formatKm(vehicle.mileage_km)}
              </span>
              <span className="flex items-center gap-1.5">
                <Fuel className="h-3.5 w-3.5 text-gray-400" />
                {getFuelLabel(vehicle.fuel_type, lang)}
              </span>
              <span>{getTransmissionLabel(vehicle.transmission, lang)}</span>
            </div>

            {vehicle.description && (
              <p className="mt-3 line-clamp-2 text-xs text-gray-400">{vehicle.description}</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B2D35] pt-3 text-xs text-gray-300">
            <span className="flex items-center gap-1 font-medium text-white">
              <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
              {vehicle.city}
              {vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
            </span>

            <span className="flex items-center gap-1.5">
              {vehicle.user?.is_verified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />}
              <span className="font-medium">
                {vehicle.user?.account_type === 'concessionnaire'
                  ? vehicle.user.company_name || 'Concessionnaire'
                  : lang === 'fr'
                    ? 'Particulier'
                    : 'Private seller'}
              </span>
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/vehicule/${vehicle.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00]"
    >
      <div className="relative h-44 w-full overflow-hidden bg-[#1C1D22]">
        <img
          src={coverImage}
          alt={vehicle.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <button
          type="button"
          onClick={handleFav}
          aria-label="Favori"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C1D22]/90 text-gray-200 transition hover:bg-[#1C1D22]"
        >
          <Heart className={`h-4 w-4 ${isFav ? 'fill-[#FA3C00] text-[#FA3C00]' : ''}`} />
        </button>
        <span className={`absolute bottom-2.5 left-2.5 rounded px-2 py-0.5 text-[11px] font-semibold ${rating.bg}`}>
          {rating.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-[#FA3C00]">
            {vehicle.title}
          </h3>
          <p className="mt-1 text-lg font-extrabold text-white">{formatFcfa(vehicle.price_fcfa)}</p>

          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400">
            <span>{vehicle.year}</span>
            <span>•</span>
            <span>{formatKm(vehicle.mileage_km)}</span>
            <span>•</span>
            <span>{getFuelLabel(vehicle.fuel_type, lang)}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#2B2D35] pt-2.5 text-xs text-gray-400">
          <span className="flex items-center gap-1 font-medium text-gray-200">
            <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
            {vehicle.city}
          </span>
          <span>{vehicle.user?.account_type === 'concessionnaire' ? 'Pro' : 'Particulier'}</span>
        </div>
      </div>
    </Link>
  );
}
