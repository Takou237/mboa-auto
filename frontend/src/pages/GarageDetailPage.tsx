import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RequestGarageQuoteModal } from '../components/RequestGarageQuoteModal';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { DARK_INPUT_CLS, getGarageVehicleTypeLabel, getWorkCategoryLabel, WORK_CATEGORIES } from '../lib/userSpace';
import type { Garage, ParkVehicle } from '../types';

interface GarageStats {
  vehicles_count: number;
  spare_parts_count: number;
  quotes_count: number;
  appointments_count: number;
}

export function GarageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useApp();

  const [garage, setGarage] = useState<Garage | null>(null);
  const [stats, setStats] = useState<GarageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [parkVehicles, setParkVehicles] = useState<ParkVehicle[]>([]);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const [showRdvForm, setShowRdvForm] = useState(false);
  const [rdvForm, setRdvForm] = useState({
    park_vehicle_id: '',
    specialty: 'mecanique',
    preferred_date: '',
    message: '',
  });
  const [rdvSuccess, setRdvSuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ garage: Garage; stats: GarageStats }>(`/garages/${id}`)
      .then((res) => {
        setGarage(res.garage);
        setStats(res.stats);
        const firstSpec = res.garage.specialties?.[0] || res.garage.garage_specialties?.[0] || 'mecanique';
        setRdvForm((prev) => ({ ...prev, specialty: firstSpec }));
      })
      .catch((err) => setError((err as Error).message || 'Garage introuvable.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles')
      .then((res) => {
        setParkVehicles(res.vehicles);
        if (res.vehicles[0]?.id) {
          setRdvForm((prev) => ({ ...prev, park_vehicle_id: String(res.vehicles[0].id) }));
        }
      })
      .catch(() => {});
  }, [token]);

  const requireAuth = () => {
    navigate(`/connexion?redirect=${encodeURIComponent(`/garages/${id}`)}`);
  };

  const handleOpenQuote = () => {
    if (!token) {
      requireAuth();
      return;
    }
    setQuoteModalOpen(true);
  };

  const handleOpenRdv = () => {
    if (!token) {
      requireAuth();
      return;
    }
    setShowRdvForm((v) => !v);
    setRdvSuccess(false);
  };

  const submitRdv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!garage) return;
    await apiRequest('/appointments', {
      method: 'POST',
      body: JSON.stringify({
        garage_id: garage.id,
        park_vehicle_id: rdvForm.park_vehicle_id ? Number(rdvForm.park_vehicle_id) : null,
        specialty: rdvForm.specialty,
        preferred_date: rdvForm.preferred_date,
        message: rdvForm.message || null,
      }),
    });
    setRdvSuccess(true);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-gray-400">
        Chargement de la fiche garage...
      </div>
    );
  }

  if (error || !garage) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Wrench className="mx-auto h-12 w-12 text-gray-600" />
        <h1 className="mt-4 text-xl font-extrabold text-white">Garage introuvable</h1>
        <p className="mt-1 text-sm text-gray-400">{error || "Ce garage n'existe pas ou a été supprimé."}</p>
        <Link
          to="/garages"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-5 py-2.5 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux garages
        </Link>
      </div>
    );
  }

  const displayName = garage.name || garage.company_name || 'Garage';
  const displayAddress = garage.address || garage.garage_address;
  const displayDescription = garage.description || garage.garage_description;
  const displaySpecialties = garage.specialties || garage.garage_specialties || [];
  const displayPhoto =
    garage.photo_path ||
    garage.garage_photo_path ||
    'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80';
  const whatsappDigits = (garage.whatsapp_number || garage.phone || '').replace(/\D/g, '');
  const mapQuery =
    garage.latitude != null && garage.longitude != null
      ? `${garage.latitude},${garage.longitude}`
      : `${displayAddress || displayName}, ${garage.city}, Cameroun`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const googleMapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5">
        <Link
          to="/garages"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’annuaire des garages
        </Link>
      </div>

      {/* Hero fiche garage */}
      <div className="overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#1C1D22]">
        <div className="relative h-56 w-full bg-[#141519] sm:h-72">
          <img src={displayPhoto} alt={displayName} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1D22] via-[#1C1D22]/40 to-transparent" />
          {garage.is_verified && (
            <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/95 px-3 py-1 text-xs font-bold text-white shadow">
              <CheckCircle2 className="h-3.5 w-3.5" /> Garage Vérifié
            </span>
          )}
        </div>

        <div className="p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-white sm:text-3xl">{displayName}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-300">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#FA3C00]" />
                  {garage.city}
                  {displayAddress ? ` — ${displayAddress}` : ''}
                </span>
                {garage.opening_hours && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {garage.opening_hours}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleOpenQuote}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FA3C00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D93400]"
              >
                <FileText className="h-4 w-4" />
                Demander un devis
              </button>
              <button
                type="button"
                onClick={handleOpenRdv}
                className="inline-flex items-center gap-2 rounded-xl border border-[#3B3E4A] bg-[#25262E] px-4 py-2.5 text-xs font-bold text-white transition hover:border-[#FA3C00]"
              >
                <Calendar className="h-4 w-4 text-[#FA3C00]" />
                Prendre rendez-vous
              </button>
            </div>
          </div>

          {/* Formulaire RDV inline */}
          {showRdvForm && (
            <div className="mt-6 rounded-xl border border-[#FA3C00]/40 bg-[#141519] p-5">
              <h2 className="text-sm font-extrabold text-white">Prendre rendez-vous chez {displayName}</h2>
              {rdvSuccess ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-400">
                  <span>Demande de rendez-vous envoyée !</span>
                  <Link to="/compte?tab=my-garages" className="underline">
                    Suivre dans Mes garages & RDV
                  </Link>
                </div>
              ) : (
                <form onSubmit={submitRdv} className="mt-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-gray-400">Véhicule (Mon Parc)</label>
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
                      <label className="mb-1 block text-xs font-bold text-gray-400">Spécialité *</label>
                      <select
                        value={rdvForm.specialty}
                        onChange={(e) => setRdvForm({ ...rdvForm, specialty: e.target.value })}
                        className={DARK_INPUT_CLS}
                      >
                        {WORK_CATEGORIES.map((w) => (
                          <option key={w.value} value={w.value}>{w.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-gray-400">Date & heure souhaitées *</label>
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
                    placeholder="Décrivez brièvement votre besoin..."
                    value={rdvForm.message}
                    onChange={(e) => setRdvForm({ ...rdvForm, message: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93400]">
                      Confirmer le RDV
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRdvForm(false)}
                      className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Description + Spécialités + Contact */}
          <div className="mt-6 grid gap-6 border-t border-[#2B2D35] pt-6 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-400">Présentation de l’atelier</h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-200">
                  {displayDescription || 'Atelier mécanique et entretien automobile multimarque à votre service.'}
                </p>
              </div>

              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-400">Véhicules pris en charge</h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(garage.vehicle_types?.length ? garage.vehicle_types : ['auto']).map((vt) => (
                    <span
                      key={vt}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#FA3C00]/35 bg-[#FA3C00]/10 px-3 py-1.5 text-xs font-bold text-[#FA3C00]"
                    >
                      {getGarageVehicleTypeLabel(vt)}
                    </span>
                  ))}
                </div>
              </div>

              {displaySpecialties.length > 0 && (
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-400">Spécialités & Services</h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {displaySpecialties.map((sp) => (
                      <span
                        key={sp}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#141519] px-3 py-1.5 text-xs font-semibold text-gray-200"
                      >
                        <Wrench className="h-3.5 w-3.5 text-[#FA3C00]" />
                        {getWorkCategoryLabel(sp)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {stats && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[#2B2D35] bg-[#141519] p-3.5">
                    <p className="text-[11px] text-gray-400">Devis réalisés</p>
                    <p className="mt-1 text-lg font-black text-white">{stats.quotes_count}</p>
                  </div>
                  <div className="rounded-xl border border-[#2B2D35] bg-[#141519] p-3.5">
                    <p className="text-[11px] text-gray-400">RDV traités</p>
                    <p className="mt-1 text-lg font-black text-white">{stats.appointments_count}</p>
                  </div>
                  <div className="rounded-xl border border-[#2B2D35] bg-[#141519] p-3.5">
                    <p className="text-[11px] text-gray-400">Véhicules en vente</p>
                    <p className="mt-1 text-lg font-black text-white">{stats.vehicles_count}</p>
                  </div>
                  <div className="rounded-xl border border-[#2B2D35] bg-[#141519] p-3.5">
                    <p className="text-[11px] text-gray-400">Pièces proposées</p>
                    <p className="mt-1 text-lg font-black text-white">{stats.spare_parts_count}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Colonne Contact & Localisation */}
            <div className="space-y-4">
              <div className="rounded-xl border border-[#2B2D35] bg-[#141519] p-4 space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-gray-400">Contacter le garage</h2>
                {garage.phone && (
                  <a
                    href={`tel:${garage.phone}`}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2B2D35] bg-[#1C1D22] py-2.5 text-xs font-bold text-white hover:border-[#FA3C00]"
                  >
                    <Phone className="h-4 w-4 text-[#FA3C00]" />
                    {garage.phone}
                  </a>
                )}
                {whatsappDigits && (
                  <a
                    href={`https://wa.me/${whatsappDigits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Discuter sur WhatsApp
                  </a>
                )}
                <a
                  href={googleMapsDirUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2B2D35] bg-[#1C1D22] py-2.5 text-xs font-bold text-emerald-400 hover:border-emerald-500"
                >
                  <Navigation className="h-4 w-4" />
                  Itinéraire Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {garage.is_verified && (
                  <p className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    Atelier vérifié par MboaAuto.cm
                  </p>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#141519]">
                <iframe
                  title={`Localisation ${displayName}`}
                  src={mapEmbedUrl}
                  className="h-52 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <RequestGarageQuoteModal
        garage={quoteModalOpen ? garage : null}
        parkVehicles={parkVehicles}
        onClose={() => setQuoteModalOpen(false)}
      />
    </div>
  );
}
