import {
  CarFront,
  Check,
  ChevronRight,
  Heart,
  Mail,
  Plus,
  Search,
  Star,
  Tag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ParkVehicle, User } from '../../types';

interface OverviewSectionProps {
  user: User;
  searchesCount: number;
  favoritesCount: number;
  inquiriesCount: number;
  parkVehicles: ParkVehicle[];
  onSelectTab: (tab: string) => void;
}

export function OverviewSection({
  user,
  searchesCount,
  favoritesCount,
  inquiriesCount,
  parkVehicles,
  onSelectTab,
}: OverviewSectionProps) {
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <div className="space-y-8 rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-8">
      {/* Salutation */}
      <div>
        <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
          Bonjour {firstName}, que souhaitez-vous faire aujourd’hui ?
        </h1>

        {/* Grille de 5 cartes d'action */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/recherche"
            className="group flex min-h-[155px] flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                Lancer une nouvelle recherche
              </h2>
            </div>
            <Search className="h-5 w-5 text-gray-300 transition group-hover:text-[#FA3C00]" />
          </Link>

          <button
            type="button"
            onClick={() => onSelectTab('searches')}
            className="group flex min-h-[155px] flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-left transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                Voir mes recherches
              </h2>
              <p className="mt-1.5 text-xs text-gray-400">
                {searchesCount === 0
                  ? 'Aucune recherche enregistrée'
                  : `${searchesCount} recherche(s) enregistrée(s)`}
              </p>
            </div>
            <Star className="h-5 w-5 text-gray-300 transition group-hover:text-[#FA3C00]" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('favorites')}
            className="group flex min-h-[155px] flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-left transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                Voir mes favoris
              </h2>
              <p className="mt-1.5 text-xs text-gray-400">
                {favoritesCount === 0
                  ? 'Aucun véhicule sauvegardé'
                  : `${favoritesCount} véhicule(s) sauvegardé(s)`}
              </p>
            </div>
            <Heart className="h-5 w-5 text-gray-300 transition group-hover:text-[#FA3C00]" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('inquiries')}
            className="group flex min-h-[155px] flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-left transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                Voir mes demandes
              </h2>
              <p className="mt-1.5 text-xs text-gray-400">
                {inquiriesCount === 0
                  ? 'Aucune demande pour le moment'
                  : `${inquiriesCount} demande(s) reçue(s)`}
              </p>
            </div>
            <Mail className="h-5 w-5 text-gray-300 transition group-hover:text-[#FA3C00]" />
          </button>

          <Link
            to="/vendre"
            className="group flex min-h-[155px] flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                Vendre mon véhicule
              </h2>
              <p className="mt-1.5 text-xs text-gray-400">
                Directement ou par annonce
              </p>
            </div>
            <Tag className="h-5 w-5 text-gray-300 transition group-hover:text-[#FA3C00]" />
          </Link>
        </div>
      </div>

      {/* Section Mes véhicules (Jumeau numérique) */}
      <div>
        <h2 className="mb-3 text-xl font-extrabold text-white">Mes véhicules</h2>

        {parkVehicles.length === 0 ? (
          <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2D35] px-5 py-4">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <Plus className="h-5 w-5 text-gray-300" />
                <span>Aucun véhicule enregistré pour le moment</span>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('park')}
                className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
              >
                Ajouter un véhicule
              </button>
            </div>

            <div className="px-5 py-5">
              <h3 className="text-sm font-bold text-white">
                Le jumeau numérique de votre véhicule
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-gray-300">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span>
                    Ne manquez plus aucune échéance : nous vous rappelons la visite technique, l’assurance ou la prochaine vidange.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span>
                    Toutes les données du véhicule en un coup d’œil : retrouvez ici vos factures, constats et pièces changées.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span>
                    Suivi des travaux et dépenses : maîtrisez le budget d’entretien et facilitez la revente avec un historique vérifié.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2D35] px-5 py-4">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <CarFront className="h-5 w-5 text-[#FA3C00]" />
                <span>{parkVehicles.length} véhicule(s) dans votre parc</span>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('park')}
                className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
              >
                Gérer mes véhicules
              </button>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              {parkVehicles.slice(0, 4).map((pv) => (
                <button
                  key={pv.id}
                  type="button"
                  onClick={() => onSelectTab('park')}
                  className="flex items-center justify-between rounded-lg border border-[#2B2D35] bg-[#16171C] px-4 py-3 text-left transition hover:border-[#FA3C00]/60"
                >
                  <div>
                    <p className="text-xs font-bold text-white">
                      {pv.brand_name} {pv.model_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {pv.plate_number || pv.vehicle_code} · {pv.mileage_km.toLocaleString('fr-FR')} km
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section Autres services */}
      <div>
        <h2 className="mb-3 text-xl font-extrabold text-white">Autres services</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/garages"
            className="group flex items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-[#FA3C00]">
                Trouver un garage certifié
              </h3>
              <p className="mt-1 text-xs text-gray-400">
                Les meilleurs ateliers et inspections pré-achat au Cameroun.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-[#FA3C00]" />
          </Link>

          <button
            type="button"
            onClick={() => onSelectTab('advice')}
            className="group flex items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-left transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-[#FA3C00]">
                Le Magazine & Conseils MboaAuto
              </h3>
              <p className="mt-1 text-xs text-gray-400">
                Indépendant et objectif. Guides d’entretien, sécurité et code de la route.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-[#FA3C00]" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('quotes')}
            className="group flex items-center justify-between gap-4 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-5 text-left transition hover:border-[#FA3C00]/60 hover:bg-[#20222A]"
          >
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-[#FA3C00]">
                Gérer mes devis & travaux
              </h3>
              <p className="mt-1 text-xs text-gray-400">
                Fini la paperasse : devis PDF, factures et suivi des réparations en ligne.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-[#FA3C00]" />
          </button>
        </div>
      </div>
    </div>
  );
}
