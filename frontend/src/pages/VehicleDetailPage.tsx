import { ArrowLeft, Calendar, Check, Eye, Fuel, Gauge, Heart, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import {
  formatFcfa,
  formatKm,
  getConditionLabel,
  getFuelLabel,
  getPriceRatingInfo,
  getTransmissionLabel,
} from '../lib/format';
import type { Vehicle } from '../types';

export function VehicleDetailPage() {
  const { id } = useParams();
  const { lang, favoriteIds, toggleFavorite, token, setAuthModalOpen } = useApp();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [similar, setSimilar] = useState<Vehicle[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const [loading, setLoading] = useState(true);

  const [inquiry, setInquiry] = useState({ sender_name: '', sender_phone: '+237 ', message: '' });
  const [inquirySent, setInquirySent] = useState(false);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [inspectionSent, setInspectionSent] = useState(false);

  useEffect(() => {
    setLoading(true);
    setActiveImg(0);
    setShowPhone(false);
    setInquirySent(false);

    apiRequest<{ vehicle: Vehicle; similar: Vehicle[] }>(`/vehicles/${id}`)
      .then((res) => {
        setVehicle(res.vehicle);
        setSimilar(res.similar);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#9CA3AF]">Chargement...</div>;
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-white">Annonce introuvable.</p>
        <Link to="/recherche" className="mt-4 inline-block text-sm font-semibold text-[#FA3C00]">
          ← Retour aux annonces
        </Link>
      </div>
    );
  }

  const images = vehicle.images?.length
    ? vehicle.images
    : [{ id: 0, vehicle_id: vehicle.id, path: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80', is_primary: true, sort_order: 0 }];

  const rating = getPriceRatingInfo(vehicle.price_rating, lang);
  const isFav = favoriteIds.includes(vehicle.id);
  const whatsappNumber = (vehicle.user?.whatsapp_number || vehicle.user?.phone || '237699451280').replace(/\D+/g, '');
  const whatsappText = encodeURIComponent(
    `Bonjour, je suis intéressé par votre ${vehicle.title} (${formatFcfa(vehicle.price_fcfa)}) sur MboaAuto.cm.`
  );

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/vehicles/${vehicle.id}/inquiries`, {
      method: 'POST',
      body: JSON.stringify(inquiry),
    });
    setInquirySent(true);
    setInquiry({ sender_name: '', sender_phone: '+237 ', message: '' });
  };

  const handleInspectionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    await apiRequest(`/vehicles/${vehicle.id}/inspections`, {
      method: 'POST',
      body: JSON.stringify({ buyer_notes: inspectionNotes }),
    });
    setInspectionSent(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Link to="/recherche" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] transition hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        {lang === 'fr' ? 'Retour aux résultats' : 'Back to results'}
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Colonne principale */}
        <div className="space-y-6 lg:col-span-2">
          {/* Galerie */}
          <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22]">
            <div className="relative h-72 w-full bg-[#141519] sm:h-[420px]">
              <img
                src={images[activeImg]?.path}
                alt={vehicle.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => toggleFavorite(vehicle.id)}
                className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-[#2B2D35] bg-[#1C1D22]/90 px-3.5 py-2 text-xs font-bold text-white shadow-md backdrop-blur-xs transition hover:bg-[#25262E]"
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-[#FA3C00] text-[#FA3C00]' : ''}`} />
                <span>{isFav ? (lang === 'fr' ? 'Enregistré' : 'Saved') : (lang === 'fr' ? 'Favori' : 'Save')}</span>
              </button>
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-[#2B2D35] p-3">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${
                      activeImg === idx ? 'border-[#FA3C00]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.path} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* En-tête mobile */}
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-extrabold text-white sm:text-2xl">{vehicle.title}</h1>
                {vehicle.has_verified_history && (
                  <span className="mt-1.5 inline-block rounded border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    Historique d’entretien suivi sur MboaAuto
                  </span>
                )}
                <p className="mt-1 flex items-center gap-3 text-xs text-[#9CA3AF]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
                    {vehicle.city}{vehicle.neighborhood ? `, ${vehicle.neighborhood}` : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {vehicle.views_count} {lang === 'fr' ? 'vues' : 'views'}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold text-white">{formatFcfa(vehicle.price_fcfa)}</p>
                <span className={`mt-1 inline-block rounded px-2.5 py-0.5 text-xs font-semibold ${rating.bg}`}>
                  {rating.label}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#2B2D35] pt-5 sm:grid-cols-4">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-5 w-5 text-[#FA3C00]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">{lang === 'fr' ? 'Année' : 'Year'}</p>
                  <p className="text-sm font-bold text-white">{vehicle.year}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Gauge className="h-5 w-5 text-[#FA3C00]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">{lang === 'fr' ? 'Kilométrage' : 'Mileage'}</p>
                  <p className="text-sm font-bold text-white">{formatKm(vehicle.mileage_km)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Fuel className="h-5 w-5 text-[#FA3C00]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">{lang === 'fr' ? 'Énergie' : 'Fuel'}</p>
                  <p className="text-sm font-bold text-white">{getFuelLabel(vehicle.fuel_type, lang)}</p>
                </div>
              </div>
              <div>
                <p className="text-[11px] text-[#9CA3AF]">{lang === 'fr' ? 'Boîte' : 'Gearbox'}</p>
                <p className="text-sm font-bold text-white">{getTransmissionLabel(vehicle.transmission, lang)}</p>
              </div>
            </div>
          </div>

          {/* Fiche technique & Description */}
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
            <h2 className="mb-4 text-lg font-extrabold text-white">
              {lang === 'fr' ? 'Caractéristiques techniques' : 'Technical specifications'}
            </h2>
            <div className="grid grid-cols-2 gap-y-3 text-sm text-white sm:grid-cols-3">
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Marque' : 'Make'}</span>
                <p className="font-semibold text-white">{vehicle.brand?.name}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Modèle' : 'Model'}</span>
                <p className="font-semibold text-white">{vehicle.car_model?.name}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Origine' : 'Condition'}</span>
                <p className="font-semibold text-white">{getConditionLabel(vehicle.condition, lang)}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Couleur' : 'Color'}</span>
                <p className="font-semibold text-white">{vehicle.color || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Puissance' : 'Power'}</span>
                <p className="font-semibold text-white">{vehicle.power_hp ? `${vehicle.power_hp} ch` : '—'}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">{lang === 'fr' ? 'Carrosserie' : 'Body'}</span>
                <p className="font-semibold uppercase text-white">{vehicle.body_type}</p>
              </div>
            </div>

            {vehicle.description && (
              <div className="mt-6 border-t border-[#2B2D35] pt-5">
                <h3 className="mb-2 text-sm font-bold text-white">
                  {lang === 'fr' ? 'Description du vendeur' : 'Seller description'}
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#9CA3AF]">
                  {vehicle.description}
                </p>
              </div>
            )}

            {vehicle.features && vehicle.features.length > 0 && (
              <div className="mt-6 border-t border-[#2B2D35] pt-5">
                <h3 className="mb-3 text-sm font-bold text-white">
                  {lang === 'fr' ? 'Équipements' : 'Equipment'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {vehicle.features.map((f) => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1 rounded-full border border-[#2B2D35] bg-[#25262E] px-3 py-1 text-xs font-medium text-gray-200"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Colonne contact vendeur */}
        <div className="space-y-4">
          <div className="sticky top-20 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5 shadow-lg">
            <div className="flex items-start justify-between border-b border-[#2B2D35] pb-4">
              <div>
                <span className="inline-block rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold uppercase text-[#9CA3AF]">
                  {vehicle.user?.account_type === 'concessionnaire'
                    ? lang === 'fr' ? 'Concessionnaire Pro' : 'Verified Dealer'
                    : lang === 'fr' ? 'Vendeur Particulier' : 'Private Seller'}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-white">
                  {vehicle.user?.company_name || vehicle.user?.name}
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  {vehicle.city}{vehicle.neighborhood ? ` — ${vehicle.neighborhood}` : ''}
                </p>
              </div>
              {vehicle.user?.is_verified && (
                <ShieldCheck className="h-6 w-6 text-emerald-400" />
              )}
            </div>

            <div className="mt-4 space-y-2.5">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{lang === 'fr' ? 'Contacter sur WhatsApp' : 'Chat on WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={() => setShowPhone(!showPhone)}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2B2D35] bg-[#25262E] py-2.5 text-sm font-bold text-white transition hover:bg-[#2F313B]"
              >
                <Phone className="h-4 w-4 text-[#FA3C00]" />
                <span>
                  {showPhone
                    ? vehicle.user?.phone || '+237 699 45 12 80'
                    : lang === 'fr' ? 'Afficher le numéro' : 'Show phone number'}
                </span>
              </button>
            </div>

            <form onSubmit={handleInquiry} className="mt-5 space-y-2.5 border-t border-[#2B2D35] pt-4">
              <p className="text-xs font-bold text-white">
                {lang === 'fr' ? 'Envoyer un message au vendeur' : 'Send a message to seller'}
              </p>
              {inquirySent ? (
                <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400">
                  {lang === 'fr' ? 'Message envoyé avec succès !' : 'Message sent successfully!'}
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    required
                    placeholder={lang === 'fr' ? 'Votre nom' : 'Your name'}
                    value={inquiry.sender_name}
                    onChange={(e) => setInquiry({ ...inquiry, sender_name: e.target.value })}
                    className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="+237 6XX XX XX XX"
                    value={inquiry.sender_phone}
                    onChange={(e) => setInquiry({ ...inquiry, sender_phone: e.target.value })}
                    className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder={lang === 'fr' ? 'Bonjour, ce véhicule est-il toujours disponible ?' : 'Hi, is this vehicle still available?'}
                    value={inquiry.message}
                    onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                    className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-md bg-[#FA3C00] py-2.5 text-sm font-bold text-white transition hover:bg-[#D93400]"
                  >
                    {lang === 'fr' ? 'Envoyer la demande' : 'Send inquiry'}
                  </button>
                </>
              )}
            </form>

            {/* Demande d'inspection pré-achat */}
            <div className="mt-5 border-t border-[#2B2D35] pt-4">
              {inspectionSent ? (
                <div className="rounded-md border border-purple-500/30 bg-purple-500/10 p-3 text-xs font-semibold text-purple-300">
                  Demande d’inspection pré-achat envoyée ! Suivez le rapport dans Mon Compte → RDV & Inspections.
                </div>
              ) : !inspectionOpen ? (
                <button
                  type="button"
                  onClick={() => (token ? setInspectionOpen(true) : setAuthModalOpen(true))}
                  className="w-full rounded-md border border-purple-500/40 bg-purple-500/15 py-2 text-xs font-bold text-purple-300 transition hover:bg-purple-500/25"
                >
                  Demander une inspection pré-achat (à distance)
                </button>
              ) : (
                <form onSubmit={handleInspectionRequest} className="space-y-2">
                  <p className="text-xs font-bold text-purple-300">Mandater un mécanicien pour inspecter ce véhicule</p>
                  <textarea
                    rows={2}
                    required
                    placeholder="Ex: Vérifier moteur, boîte auto, climatisation et papiers..."
                    value={inspectionNotes}
                    onChange={(e) => setInspectionNotes(e.target.value)}
                    className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-xs text-white placeholder:text-gray-500"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-md bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-500">
                      Envoyer
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectionOpen(false)}
                      className="rounded-md border border-[#2B2D35] px-3 py-1.5 text-xs text-gray-300"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Véhicules similaires */}
      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-extrabold text-white">
            {lang === 'fr' ? 'Véhicules similaires au Cameroun' : 'Similar vehicles in Cameroon'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <VehicleCard key={s.id} vehicle={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
