import { Heart, Mail, MapPin, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  formatKm,
  formatListingPrice,
  getConditionLabel,
  getFuelLabel,
  getListingTypeLabel,
  getPriceRatingInfo,
  getTransmissionLabel,
} from '../lib/format';
import type { Vehicle } from '../types';

interface VehicleCardProps {
  vehicle: Vehicle;
  layout?: 'grid' | 'row';
}

export function VehicleCard({ vehicle, layout = 'grid' }: VehicleCardProps) {
  const { lang, favoriteIds, toggleFavorite } = useApp();
  const navigate = useNavigate();
  const isFav = favoriteIds.includes(vehicle.id);
  const rating = getPriceRatingInfo(vehicle.price_rating, lang);
  const coverImage =
    vehicle.images?.[0]?.path ||
    'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80';
  const extraThumbs = (vehicle.images ?? []).slice(0, 3);
  const reviewCount = 14 + ((vehicle.id * 17) % 85);

  const handleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite(vehicle.id);
  };

  const handleContact = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/vehicule/${vehicle.id}#contact`);
  };

  const filledBars =
    vehicle.price_rating === 'very_good' ? 5 : vehicle.price_rating === 'good' ? 4 : 3;
  const barColor =
    vehicle.price_rating === 'fair' ? 'bg-amber-400' : 'bg-emerald-500';
  const ratingLabel =
    vehicle.price_rating === 'very_good'
      ? lang === 'fr'
        ? 'Très bon prix'
        : 'Great price'
      : vehicle.price_rating === 'good'
        ? lang === 'fr'
          ? 'Bon prix'
          : 'Good price'
        : lang === 'fr'
          ? 'Prix juste'
          : 'Fair price';

  if (layout === 'row') {
    const sellerName =
      vehicle.user?.account_type === 'concessionnaire'
        ? vehicle.user.company_name || vehicle.user.name
        : vehicle.user?.name || (lang === 'fr' ? 'Particulier' : 'Private seller');

    return (
      <Link
        to={`/vehicule/${vehicle.id}`}
        className="group block overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22] transition hover:border-[#FA3C00]/80"
      >
        <div className="flex flex-col gap-4 p-4 sm:flex-row">
          {/* Left Image + 3-thumb strip */}
          <div className="relative w-full shrink-0 sm:w-64">
            <div className="relative h-44 w-full overflow-hidden rounded-lg bg-[#131418]">
              <img
                src={coverImage}
                alt={vehicle.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              {vehicle.is_featured && (
                <span className="absolute -left-7 top-3 w-24 -rotate-45 bg-[#FA3C00] py-0.5 text-center text-[11px] font-bold text-white shadow-sm">
                  Top
                </span>
              )}
            </div>

            {extraThumbs.length > 1 && (
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {extraThumbs.map((img) => (
                  <div
                    key={img.id}
                    className="h-12 overflow-hidden rounded bg-[#131418]"
                  >
                    <img
                      src={img.path}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Info */}
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                    vehicle.listing_type === 'rent'
                      ? 'bg-[#7C5DFA]/20 text-purple-300 border border-[#7C5DFA]/40'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {getListingTypeLabel(vehicle.listing_type, lang)}
                </span>
                {vehicle.is_featured && (
                  <span className="rounded bg-[#2A2C34] px-2 py-0.5 text-[11px] font-medium text-gray-300">
                    {lang === 'fr' ? 'Sponsorisée' : 'Sponsored'}
                  </span>
                )}
                <h3 className="text-base font-bold text-white group-hover:text-[#FA3C00] sm:text-lg">
                  {vehicle.title}
                </h3>
              </div>

              <p className="mt-0.5 line-clamp-1 text-xs text-gray-300">
                {vehicle.description ||
                  `${vehicle.brand?.name ?? ''} ${vehicle.car_model?.name ?? ''} • ${getTransmissionLabel(vehicle.transmission, lang)}`}
              </p>

              {/* Price + 5-segment price rating meter */}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-xl font-extrabold text-white">
                  {formatListingPrice(vehicle.price_fcfa, vehicle.listing_type, vehicle.rent_period, lang)}
                </p>

                <div className="flex flex-col">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-3.5 rounded-[1px] ${
                          idx <= filledBars ? barColor : 'bg-[#353742]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="mt-0.5 text-[11px] font-medium text-gray-200">
                    {ratingLabel}
                  </span>
                </div>
              </div>

              {/* Specs line */}
              <p className="mt-3 text-xs leading-relaxed text-gray-300">
                <span className="font-bold text-white">
                  {getConditionLabel(vehicle.condition, lang)}
                </span>
                {' • '}PI {vehicle.year}
                {' • '}
                {formatKm(vehicle.mileage_km)}
                {vehicle.power_hp ? ` • ${vehicle.power_hp} Ch` : ''}
                {' • '}
                {getFuelLabel(vehicle.fuel_type, lang)}
                {' • '}
                {getTransmissionLabel(vehicle.transmission, lang)}
              </p>
              {vehicle.has_verified_history && (
                <span className="mt-2 inline-block rounded border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  Historique suivi MboaAuto
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom dealer & actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2B2D35] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2A2C34] text-[11px] font-bold text-white">
              {sellerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">{sellerName}</span>
                <span className="flex items-center text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-3 w-3 fill-amber-400 text-amber-400" />
                  ))}
                </span>
                <span className="text-[11px] text-gray-400">({reviewCount})</span>
              </div>
              <p className="text-[11px] text-gray-400">
                CM-{vehicle.city}
                {vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleContact}
              className="flex items-center gap-1.5 rounded-md bg-[#7C5DFA] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6A48F0]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Contact</span>
            </button>
            <button
              type="button"
              onClick={handleFav}
              className={`flex items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold transition ${
                isFav
                  ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                  : 'border-[#7C5DFA] text-white hover:bg-[#7C5DFA]/15'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-[#FA3C00] text-[#FA3C00]' : ''}`} />
              <span>{lang === 'fr' ? 'Sauvegarder' : 'Save'}</span>
            </button>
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
        <span
          className={`absolute left-2.5 top-2.5 rounded px-2 py-0.5 text-[10px] font-bold shadow ${
            vehicle.listing_type === 'rent'
              ? 'bg-[#7C5DFA] text-white'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {getListingTypeLabel(vehicle.listing_type, lang)}
        </span>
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
          <p className="mt-1 text-lg font-extrabold text-white">
            {formatListingPrice(vehicle.price_fcfa, vehicle.listing_type, vehicle.rent_period, lang)}
          </p>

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
