import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Mail,
  MapPin,
  Printer,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { User } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';
import { estimateVehiclePriceFcfa } from '../../types/sellFlow';

interface GaragePartner {
  id: number;
  name: string;
  company_name: string | null;
  city: string;
  garage_address: string | null;
  phone: string | null;
}

interface DirectSaleFlowProps {
  draft: SellDraftData;
  user: User | null;
  token: string | null;
  onAuthRequired: () => void;
  onCreateAd: () => void;
  onBack: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Sur place : Comment se déroule le rendez-vous ?',
    a: 'Un expert du point de vente inspecte votre véhicule pendant environ 30 à 45 minutes (essai routier, vérification mécanique et documents) puis vous remet une offre d’achat ferme sans engagement.',
  },
  {
    q: 'Annulation ! Et si le rendez-vous ne me convient finalement pas ?',
    a: 'Vous pouvez annuler ou reporter gratuitement votre rendez-vous à tout moment depuis votre espace client.',
  },
  {
    q: 'Dois-je vendre immédiatement ? Ou puis-je y réfléchir à deux fois ?',
    a: 'L’offre remise sur place est sans obligation. Vous êtes libre d’accepter immédiatement ou de prendre le temps de réfléchir.',
  },
  {
    q: 'Je veux vendre ! Que se passe-t-il maintenant ?',
    a: 'Si vous acceptez l’offre, vous signez le contrat de cession sur place, le paiement est effectué rapidement et le point de vente s’occupe des formalités.',
  },
];

export function DirectSaleFlow({
  draft,
  user,
  token,
  onAuthRequired,
  onCreateAd,
  onBack,
}: DirectSaleFlowProps) {
  const [garages, setGarages] = useState<GaragePartner[]>([]);
  const [selectedGarageId, setSelectedGarageId] = useState<number | null>(null);
  const [showMoreInfo, setShowMoreInfo] = useState(false);

  const tomorrow = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  const [preferredDate, setPreferredDate] = useState(tomorrow);
  const [preferredTime, setPreferredTime] = useState('09:30');
  const [firstName, setFirstName] = useState(draft.firstName || user?.name.split(' ')[0] || '');
  const [lastName, setLastName] = useState(draft.lastName || user?.name.split(' ').slice(1).join(' ') || '');
  const [phone, setPhone] = useState(draft.phoneNumber || user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [vin, setVin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const estimatedPrice = estimateVehiclePriceFcfa(draft);
  const vehicleLabel = `${draft.brandName || 'Véhicule'} ${draft.modelName || ''}`.trim();

  useEffect(() => {
    apiRequest<{ garages: GaragePartner[] }>('/garages')
      .then((res) => {
        const list = res.garages || [];
        setGarages(list);
        if (list.length > 0) setSelectedGarageId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const selectedGarage = garages.find((g) => g.id === selectedGarageId) || garages[0];

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onAuthRequired();
      return;
    }
    if (!selectedGarageId) {
      setError('Veuillez sélectionner un point de vente.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          garage_id: selectedGarageId,
          specialty: `Vente directe — ${vehicleLabel} (${draft.year})`,
          preferred_date: preferredDate,
          message: [
            `Client: ${firstName} ${lastName}`,
            `Tél: ${phone} | Email: ${email}`,
            `Créneau souhaité: ${preferredTime}`,
            `Prix estimé: ${estimatedPrice}`,
            vin ? `VIN: ${vin}` : '',
            message ? `Notes: ${message}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        }),
      });
      setConfirmed(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la prise de rendez-vous.');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadIcs = () => {
    const start = preferredDate.replace(/-/g, '') + 'T' + preferredTime.replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${start}`,
      `SUMMARY:Rendez-vous MboaAuto - Vente directe ${vehicleLabel}`,
      `LOCATION:${selectedGarage?.company_name || selectedGarage?.name || 'Point de vente MboaAuto'}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rendez-vous-mboaauto.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (confirmed) {
    return (
      <div className="space-y-6 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2B2D35] pb-5">
          <div>
            <p className="text-xs font-bold text-gray-400">Ventes directes</p>
            <h1 className="mt-1 flex items-center gap-2.5 text-2xl font-extrabold text-white">
              <span>Votre rendez-vous est confirmé !</span>
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
            </h1>
            <p className="mt-1 text-sm text-gray-300">Pour votre {vehicleLabel}</p>
          </div>
          <div className="text-right text-xs text-gray-300">
            <p className="font-bold text-white">Avez-vous besoin d’aide ?</p>
            <p className="mt-0.5">+237 699 00 00 00</p>
            <p className="mt-1 text-[11px] text-gray-400">
              Nous avons enregistré tous les détails de votre rendez-vous.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-bold text-white">Votre rendez-vous à notre point de vente</p>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-lg font-extrabold text-emerald-400">{preferredDate}</span>
            <span className="text-lg font-extrabold text-emerald-400">
              {preferredTime} (Durée : environ 1 heure)
            </span>
            <div className="text-right">
              <p className="text-lg font-extrabold text-emerald-400">{formatFcfa(estimatedPrice)}</p>
              <p className="text-[11px] text-gray-400 underline">Prix d’achat estimé</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={downloadIcs}
              className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93400]"
            >
              Ajouter au calendrier
            </button>
            <button
              type="button"
              onClick={() => setConfirmed(false)}
              className="rounded-lg border border-purple-500/60 px-4 py-2 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
            >
              Modifier / Annuler le rendez-vous
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/60 px-4 py-2 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimer</span>
            </button>
          </div>
        </div>

        {selectedGarage && (
          <div className="grid gap-6 border-t border-[#2B2D35] pt-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold text-gray-300">Votre point de vente se trouve ici.</p>
              <p className="mt-2 text-base font-extrabold text-white">
                {selectedGarage.company_name || selectedGarage.name}
              </p>
              <p className="mt-1 text-xs text-gray-300">
                {selectedGarage.garage_address || selectedGarage.city}
              </p>
              <p className="mt-0.5 text-xs text-gray-400">{selectedGarage.city}, Cameroun</p>
            </div>
            <div className="flex items-center justify-center rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-center">
              <div>
                <MapPin className="mx-auto mb-2 h-7 w-7 text-[#FA3C00]" />
                <p className="text-xs font-bold text-white">
                  {selectedGarage.company_name || selectedGarage.name}
                </p>
                <p className="text-[11px] text-gray-400">{selectedGarage.city}</p>
              </div>
            </div>
          </div>
        )}

        {/* Checklist */}
        <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5">
          <h3 className="text-sm font-extrabold text-white">
            Veuillez apporter les éléments suivants lors de votre rendez-vous :
          </h3>
          <div className="mt-4 grid gap-4 text-xs text-gray-300 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="font-bold text-white">Nécessaire</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Carte grise / Document d’immatriculation</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Pièce d’identité du propriétaire</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Toutes les clés du véhicule</span>
              </label>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white">Recommandé</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Carnet d’entretien et factures</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Rapport de dernière visite technique</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-purple-500" />
                <span>Jeux de pneus et accessoires</span>
              </label>
            </div>
          </div>
        </div>

        {/* Voilà comment ça continue */}
        <div className="space-y-4 border-t border-[#2B2D35] pt-6">
          <h3 className="text-base font-extrabold text-white">Voilà comment ça continue</h3>
          <div className="grid gap-5 text-xs text-gray-300 sm:grid-cols-3">
            <div className="space-y-2">
              <Mail className="h-7 w-7 text-purple-400" />
              <p className="leading-relaxed">
                Vous recevez les informations importantes concernant votre rendez-vous dans votre
                espace client.
              </p>
            </div>
            <div className="space-y-2">
              <Calendar className="h-7 w-7 text-[#FA3C00]" />
              <p className="leading-relaxed">
                Lors du rendez-vous, l’expert inspecte votre véhicule et vous remet une offre
                transparente.
              </p>
            </div>
            <div className="space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
              <p className="leading-relaxed">
                C’est vous qui décidez de vendre votre voiture. Paiement rapide et formalités
                simplifiées.
              </p>
            </div>
          </div>
        </div>

        {/* Avis */}
        <div className="grid items-center gap-5 border-t border-[#2B2D35] pt-6 sm:grid-cols-2">
          <img
            src="https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80"
            alt="Remise de clés"
            className="h-44 w-full rounded-xl object-cover"
          />
          <div className="space-y-3 text-xs text-gray-300">
            <div>
              <p>« Service rapide et professionnel à Douala. Offre juste et paiement immédiat. »</p>
              <div className="mt-1 flex gap-0.5 text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
              </div>
            </div>
            <div>
              <p>« Équipe accueillante et transparente sur l’inspection technique. »</p>
              <div className="mt-1 flex gap-0.5 text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
              </div>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="space-y-2 border-t border-[#2B2D35] pt-6">
          <h3 className="mb-3 text-base font-extrabold text-white">
            Avez-vous des questions concernant votre rendez-vous ?
          </h3>
          {FAQ_ITEMS.map((item, idx) => (
            <div key={item.q} className="rounded-lg border border-[#2B2D35] bg-[#1B1C22]">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-white"
              >
                <span>{item.q}</span>
                {openFaq === idx ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {openFaq === idx && (
                <p className="border-t border-[#2B2D35] px-4 py-3 text-xs leading-relaxed text-gray-300">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Bannière Vendez via petite annonce */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#16171C] px-6 py-5">
        <p className="text-base font-extrabold text-white sm:text-lg">
          Vendez votre <span className="text-emerald-400">{draft.brandName || 'véhicule'}</span> via
          une petite annonce
        </p>
        <button
          type="button"
          onClick={onCreateAd}
          className="rounded-lg border border-purple-500 px-8 py-2.5 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15"
        >
          Créer une annonce
        </button>
      </div>

      <div className="flex items-center gap-4 text-xs font-semibold text-gray-400">
        <div className="h-px flex-1 bg-[#2B2D35]" />
        <span>ou</span>
        <div className="h-px flex-1 bg-[#2B2D35]" />
      </div>

      {/* Vente directe */}
      <div className="rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-8">
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-white sm:text-2xl">
            Vente directe de votre <span className="text-emerald-400">{vehicleLabel}</span> à un
            point de vente agréé
          </h1>
          <p className="mt-2 text-xs text-gray-300">
            Il s’agit du prix d’achat moyen payé par les partenaires pour un modèle comparable.
          </p>
          <p className="mt-2 text-2xl font-black text-emerald-400">
            {formatFcfa(estimatedPrice)}
          </p>
        </div>

        {/* La vente directe expliquée simplement */}
        <div className="mx-auto mt-6 max-w-xl rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-center">
          <p className="text-xs font-extrabold text-white">La vente directe expliquée simplement</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px] text-gray-300">
            <div className="flex flex-col items-center gap-1.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <span>Évaluation réussie du véhicule</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Calendar className="h-5 w-5 text-gray-300" />
              <span>Prenez rendez-vous gratuitement</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Star className="h-5 w-5 text-gray-300" />
              <span>Évaluation d’expert et offre de vente</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowMoreInfo((p) => !p)}
            className="mt-4 w-full rounded-lg border border-purple-500/60 py-2 text-xs font-bold text-purple-300 transition hover:bg-purple-500/15"
          >
            {showMoreInfo ? 'Masquer les détails' : 'Plus d’informations'}
          </button>

          {showMoreInfo && (
            <div className="mt-5 space-y-3 border-t border-[#2B2D35] pt-4 text-left text-xs text-gray-300">
              {[
                '1. Réservation facile : prenez rendez-vous en quelques clics dans un garage agréé.',
                '2. Vérification professionnelle gratuite : inspection de 30 minutes par nos experts.',
                '3. Offre d’achat non contraignante : recevez une offre sur place sans obligation.',
                '4. Paiement rapide : si vous acceptez, le règlement est traité rapidement.',
                '5. Formalités simplifiées : le point de vente vous accompagne pour les documents.',
              ].map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleBookAppointment} className="mx-auto mt-8 max-w-xl space-y-6">
          {/* 1. Station d'achat */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-white">
                1. Choisissez votre station d’achat
              </h2>
              <span className="text-xs text-gray-400">Ville : {draft.city}</span>
            </div>

            <div className="rounded-lg border border-[#293A66] bg-[#182342] p-3 text-xs text-blue-100">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
                <span>
                  L’adresse complète du concessionnaire vous sera confirmée après la prise de
                  rendez-vous.
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {garages.map((g, idx) => (
                <label
                  key={g.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 transition ${
                    selectedGarageId === g.id
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-[#2B2D35] bg-[#1B1C22] hover:border-[#3A3D47]'
                  }`}
                >
                  <input
                    type="radio"
                    name="garage"
                    checked={selectedGarageId === g.id}
                    onChange={() => setSelectedGarageId(g.id)}
                    className="accent-purple-500"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">
                        {g.company_name || g.name}
                      </span>
                      {idx === 0 && (
                        <span className="rounded bg-[#2B2D35] px-1.5 py-0.5 text-[10px] font-bold text-gray-200">
                          Recommandé
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400">
                      {g.city} {g.garage_address ? `• ${g.garage_address}` : ''}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 2. Rendez-vous */}
          <div className="space-y-3 border-t border-[#2B2D35] pt-5">
            <h2 className="text-sm font-extrabold text-white">
              2. Choisissez votre rendez-vous dès maintenant
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Date</label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Heure</label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full rounded-lg border border-[#353844] bg-[#16171C] py-2 pl-9 pr-3 text-xs text-white"
                  >
                    {['08:30', '09:30', '11:00', '14:00', '15:30', '17:00'].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-gray-400">Durée : environ 1 heure</p>
          </div>

          {/* 3. Coordonnées */}
          <div className="space-y-3 border-t border-[#2B2D35] pt-5">
            <h2 className="text-sm font-extrabold text-white">3. Vos coordonnées</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">* Prénom</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">* Nom de famille</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">
                  * Numéro de téléphone
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 6XX XXX XXX"
                  className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">* Adresse email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-200">
                Votre message à notre service d’achat
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Détails optionnels sur l’état du véhicule, équipements spéciaux..."
                className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-200">
                Numéro d’identification du véhicule (VIN)
              </label>
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                placeholder="Numéro VIN à 17 caractères (optionnel)"
                className="w-full rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
              {error}
            </div>
          )}

          {/* Résumé */}
          <div className="space-y-3 border-t border-[#2B2D35] pt-5">
            <p className="text-center text-sm font-extrabold text-white">
              Résumé de votre rendez-vous
            </p>
            {selectedGarage && (
              <div className="flex items-center gap-3 rounded-lg border border-[#293A66] bg-[#182342] p-3 text-xs text-blue-100">
                <Calendar className="h-4 w-4 shrink-0 text-blue-300" />
                <div>
                  <p className="font-bold text-white">
                    {selectedGarage.company_name || selectedGarage.name}
                  </p>
                  <p>
                    {preferredDate}, {preferredTime} — durée approximative 1 heure
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-semibold text-gray-400 underline hover:text-white"
              >
                Retour
              </button>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <Check className="h-4 w-4" />
                  Gratuit pour vous !
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#FA3C00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
                >
                  {submitting ? 'Confirmation...' : 'Prenez rendez-vous dès maintenant'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
