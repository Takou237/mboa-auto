import { Calendar, CheckCircle2, ExternalLink, FileText, LocateFixed, MapPin, Navigation, Phone, Plus, Search, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AddGarageModal } from '../components/AddGarageModal';
import { RequestGarageQuoteModal } from '../components/RequestGarageQuoteModal';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { DARK_INPUT_CLS, GARAGE_VEHICLE_TYPES, getGarageVehicleTypeLabel, getWorkCategoryLabel, WORK_CATEGORIES } from '../lib/userSpace';
import type { Garage, ParkVehicle } from '../types';

export function GaragesPage() {
  const { token, meta } = useApp();
  const navigate = useNavigate();

  const [garages, setGarages] = useState<Garage[]>([]);
  const [city, setCity] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [search, setSearch] = useState('');
  const [selectedGarage, setSelectedGarage] = useState<Garage | null>(null);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [loading, setLoading] = useState(true);

  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [bookingGarage, setBookingGarage] = useState<Garage | null>(null);
  const [quoteGarage, setQuoteGarage] = useState<Garage | null>(null);
  const [addGarageOpen, setAddGarageOpen] = useState(false);

  const [rdvForm, setRdvForm] = useState({
    park_vehicle_id: '',
    specialty: 'mecanique',
    preferred_date: '',
    message: '',
  });
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const fetchGarages = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (specialty) params.set('specialty', specialty);
    if (vehicleType) params.set('vehicle_type', vehicleType);
    if (search.trim()) params.set('q', search.trim());

    apiRequest<{ garages: Garage[] }>(`/garages?${params.toString()}`)
      .then((res) => setGarages(res.garages))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchGarages();
  }, [city, specialty, vehicleType, search]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles')
      .then((res) => setParkVehicles(res.vehicles))
      .catch(() => {});
  }, [token]);

  const requireLogin = () => {
    navigate('/connexion?redirect=%2Fgarages');
  };

  const openAddGarage = () => {
    if (!token) {
      requireLogin();
      return;
    }
    setAddGarageOpen(true);
  };

  const openQuoteModal = (g: Garage) => {
    if (!token) {
      requireLogin();
      return;
    }
    setQuoteGarage(g);
  };

  const openBooking = (g: Garage) => {
    if (!token) {
      requireLogin();
      return;
    }
    setBookingGarage(g);
    setBookingSuccess(false);
    setRdvForm({
      park_vehicle_id: parkVehicles[0]?.id ? String(parkVehicles[0].id) : '',
      specialty: g.specialties?.[0] || g.garage_specialties?.[0] || 'mecanique',
      preferred_date: '',
      message: '',
    });
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingGarage) return;
    await apiRequest('/appointments', {
      method: 'POST',
      body: JSON.stringify({
        garage_id: bookingGarage.id,
        park_vehicle_id: rdvForm.park_vehicle_id ? Number(rdvForm.park_vehicle_id) : null,
        specialty: rdvForm.specialty,
        preferred_date: rdvForm.preferred_date,
        message: rdvForm.message || null,
      }),
    });
    setBookingSuccess(true);
    setTimeout(() => setBookingGarage(null), 1500);
  };

  const requestUserLocation = (onReady?: (pos: { lat: number; lng: number }) => void) => {
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(coords);
        setGeoStatus('ready');
        onReady?.(coords);
      },
      () => {
        setGeoStatus('error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectGarageOnMap = (g: Garage) => {
    setSelectedGarage(g);
    if (!userPos && geoStatus !== 'loading') {
      requestUserLocation();
    }
  };

  const selectedDestination = selectedGarage
    ? (selectedGarage.latitude != null && selectedGarage.longitude != null
        ? `${selectedGarage.latitude},${selectedGarage.longitude}`
        : `${selectedGarage.address || selectedGarage.garage_address || selectedGarage.name || selectedGarage.company_name}, ${selectedGarage.city}, Cameroun`)
    : null;

  const mapQuery = selectedDestination || `garage automobile ${city || 'Cameroun'}`;
  const mapEmbedUrl =
    selectedDestination && userPos
      ? `https://maps.google.com/maps?saddr=${userPos.lat},${userPos.lng}&daddr=${encodeURIComponent(selectedDestination)}&output=embed`
      : `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  const googleMapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`garage automobile ${city || 'Cameroun'}`)}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Annuaire des Garages & Spécialistes</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Consultez les fiches garages, demandez un devis ou prenez rendez-vous en ligne.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddGarage}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D93400]"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter mon garage
          </button>
          <button
            type="button"
            onClick={() => requestUserLocation()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              geoStatus === 'ready'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[#2B2D35] bg-[#1C1D22] text-gray-200 hover:border-gray-500 hover:text-white'
            }`}
          >
            <LocateFixed className={`h-3.5 w-3.5 ${geoStatus === 'ready' ? 'text-emerald-400' : 'text-gray-400'}`} />
            {geoStatus === 'loading'
              ? 'Localisation...'
              : geoStatus === 'ready'
                ? 'Position GPS active'
                : 'Activer ma position'}
          </button>
          <a
            href={googleMapsSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-bold text-gray-200 transition hover:border-gray-500 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
            Google Maps ({city || 'Cameroun'})
          </a>
        </div>
      </div>

      {/* Carte Google Maps (affichée uniquement lorsqu'un garage est sélectionné) */}
      {selectedGarage && (
        <div className="mb-6 overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B2D35] px-4 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <MapPin className="h-4 w-4 text-[#FA3C00]" />
              Trajet vers <span className="text-[#FA3C00]">{selectedGarage.name || selectedGarage.company_name}</span>
              {userPos ? (
                <span className="text-emerald-400"> (depuis votre position GPS)</span>
              ) : (
                <span className="text-[#9CA3AF]"> (activez votre position pour voir le trajet)</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setSelectedGarage(null)}
              className="font-semibold text-[#FA3C00] hover:underline"
            >
              Fermer la carte
            </button>
          </div>
          <iframe
            title="Carte des garages sur Google Maps"
            src={mapEmbedUrl}
            className="h-60 w-full border-0 sm:h-80"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}

      {/* Filtres */}
      <div className="mb-6 grid gap-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
          <input
            type="text"
            placeholder="Nom du garage, quartier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${DARK_INPUT_CLS} pl-9`}
          />
        </div>
        <select value={city} onChange={(e) => setCity(e.target.value)} className={DARK_INPUT_CLS}>
          <option value="">Toutes les villes</option>
          {(meta?.cities.map((c) => c.name) || ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi']).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className={DARK_INPUT_CLS}>
          <option value="">Tous types de véhicules</option>
          {GARAGE_VEHICLE_TYPES.map((vt) => (
            <option key={vt.value} value={vt.value}>
              {vt.label}
            </option>
          ))}
        </select>
        <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={DARK_INPUT_CLS}>
          <option value="">Toutes spécialités</option>
          {WORK_CATEGORIES.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label}
            </option>
          ))}
        </select>
      </div>

      {/* Modal RDV */}
      {bookingGarage && (
        <div className="mb-6 rounded-xl border border-[#FA3C00]/50 bg-[#1C1D22] p-5">
          <h2 className="text-base font-extrabold text-white">
            Prendre rendez-vous chez {bookingGarage.name || bookingGarage.company_name}
          </h2>
          {bookingSuccess ? (
            <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-400">
              Demande de rendez-vous envoyée ! Suivez son statut dans votre Espace Utilisateur → Mes garages & RDV.
            </div>
          ) : (
            <form onSubmit={submitBooking} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Véhicule (Mon Parc)</label>
                  <select
                    value={rdvForm.park_vehicle_id}
                    onChange={(e) => setRdvForm({ ...rdvForm, park_vehicle_id: e.target.value })}
                    className={DARK_INPUT_CLS}
                  >
                    <option value="">Non précisé</option>
                    {parkVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand_name} {v.model_name} ({v.vehicle_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Spécialité *</label>
                  <select
                    value={rdvForm.specialty}
                    onChange={(e) => setRdvForm({ ...rdvForm, specialty: e.target.value })}
                    className={DARK_INPUT_CLS}
                  >
                    {WORK_CATEGORIES.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Date & heure souhaitées *</label>
                  <input
                    type="datetime-local"
                    required
                    value={rdvForm.preferred_date}
                    onChange={(e) => setRdvForm({ ...rdvForm, preferred_date: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <textarea
                rows={2}
                placeholder="Décrivez brièvement le besoin..."
                value={rdvForm.message}
                onChange={(e) => setRdvForm({ ...rdvForm, message: e.target.value })}
                className={DARK_INPUT_CLS}
              />
              <div className="flex gap-2">
                <button type="submit" className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#e03600]">
                  Confirmer le RDV
                </button>
                <button
                  type="button"
                  onClick={() => setBookingGarage(null)}
                  className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300"
                >
                  Annuler
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-[#9CA3AF]">Chargement des garages...</p>
      ) : garages.length === 0 ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-10 text-center">
          <Wrench className="mx-auto h-10 w-10 text-gray-600" />
          <p className="mt-3 text-sm font-bold text-white">Aucun garage trouvé pour ces critères</p>
          <button
            type="button"
            onClick={openAddGarage}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter mon garage
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {garages.map((g) => {
            const displayName = g.name || g.company_name || 'Garage';
            const displayAddress = g.address || g.garage_address;
            const displayDescription = g.description || g.garage_description;
            const displaySpecialties = g.specialties || g.garage_specialties || [];
            const displayVehicleTypes = g.vehicle_types?.length ? g.vehicle_types : ['auto'];
            const displayPhoto = g.photo_path || g.garage_photo_path;
            const isSelected = selectedGarage?.id === g.id;
            const dest =
              g.latitude != null && g.longitude != null
                ? `${g.latitude},${g.longitude}`
                : `${displayAddress || displayName}, ${g.city}, Cameroun`;
            const dirUrl = userPos
              ? `https://www.google.com/maps/dir/?api=1&origin=${userPos.lat},${userPos.lng}&destination=${encodeURIComponent(dest)}`
              : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
            return (
              <div
                key={g.id}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-[#1C1D22] transition ${
                  isSelected ? 'border-[#FA3C00] ring-1 ring-[#FA3C00]/40' : 'border-[#2B2D35] hover:border-[#3B3E4A]'
                }`}
              >
                <div>
                  <Link to={`/garages/${g.id}`} className="relative block h-40 w-full overflow-hidden bg-[#141519]">
                    {displayPhoto ? (
                      <img
                        src={displayPhoto}
                        alt={displayName}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-600">
                        <Wrench className="h-10 w-10" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1D22] via-transparent to-transparent" />
                    {g.is_verified && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                        <CheckCircle2 className="h-3 w-3" /> Vérifié
                      </span>
                    )}
                  </Link>

                  <div className="p-5 pb-0">
                    <Link to={`/garages/${g.id}`} className="block text-base font-extrabold text-white hover:text-[#FA3C00]">
                      {displayName}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 text-xs text-[#9CA3AF]">
                      <MapPin className="h-3.5 w-3.5 text-gray-400" />
                      {g.city}
                      {displayAddress ? ` — ${displayAddress}` : ''}
                    </p>
                    {displayDescription && (
                      <p className="mt-2 line-clamp-2 text-xs text-gray-300">{displayDescription}</p>
                    )}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {displayVehicleTypes.map((vt) => (
                        <span key={vt} className="rounded border border-[#FA3C00]/30 bg-[#FA3C00]/10 px-2 py-0.5 text-[10px] font-bold text-[#FA3C00]">
                          {getGarageVehicleTypeLabel(vt)}
                        </span>
                      ))}
                    </div>
                    {displaySpecialties.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {displaySpecialties.slice(0, 4).map((sp) => (
                          <span key={sp} className="rounded bg-[#25262E] px-2 py-0.5 text-[10px] font-semibold text-gray-300">
                            {getWorkCategoryLabel(sp)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mx-5 mb-5 mt-4 space-y-2.5 border-t border-[#2B2D35] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {g.phone && (
                        <a href={`tel:${g.phone}`} className="inline-flex items-center gap-1 text-xs font-semibold text-gray-300 hover:text-white">
                          <Phone className="h-3.5 w-3.5 text-gray-400" />
                          {g.phone}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSelectGarageOnMap(g)}
                        className="inline-flex items-center gap-1 rounded bg-[#25262E] px-2 py-1 text-[11px] font-semibold text-gray-200 transition hover:bg-[#2F313B] hover:text-white"
                      >
                        <MapPin className="h-3 w-3 text-gray-400" />
                        Trajet
                      </button>
                      <a
                        href={dirUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#25262E] px-2 py-1 text-[11px] font-semibold text-emerald-400 transition hover:bg-[#2F313B]"
                      >
                        <Navigation className="h-3 w-3" />
                        GPS
                      </a>
                    </div>
                    <Link
                      to={`/garages/${g.id}`}
                      className="text-xs font-bold text-[#FA3C00] hover:underline"
                    >
                      Détails →
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openQuoteModal(g)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FA3C00] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#D93400]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Devis
                    </button>
                    <button
                      type="button"
                      onClick={() => openBooking(g)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3B3E4A] bg-[#25262E] px-3 py-2 text-xs font-bold text-white transition hover:border-[#FA3C00]"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Prendre RDV
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddGarageModal
        open={addGarageOpen}
        onClose={() => setAddGarageOpen(false)}
        onSaved={() => fetchGarages()}
      />

      <RequestGarageQuoteModal
        garage={quoteGarage}
        parkVehicles={parkVehicles}
        onClose={() => setQuoteGarage(null)}
      />
    </div>
  );
}
