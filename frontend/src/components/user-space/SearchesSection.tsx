import { BellRing, Trash2, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { SavedSearch } from '../../types';

interface SearchesSectionProps {
  searches: SavedSearch[];
  onDeleteSearch: (id: number) => void;
}

export function SearchesSection({ searches, onDeleteSearch }: SearchesSectionProps) {
  const [subTab, setSubTab] = useState<'searches' | 'dealers'>('searches');

  return (
    <div className="overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#16171C]">
      {/* Onglets supérieurs façon mobile.de */}
      <div className="grid grid-cols-2 border-b border-[#2B2D35]">
        <button
          type="button"
          onClick={() => setSubTab('searches')}
          className={`py-3.5 text-center text-xs font-bold transition sm:text-sm ${
            subTab === 'searches'
              ? 'border-b-2 border-[#FA3C00] text-[#FA3C00]'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          Mes recherches
        </button>
        <button
          type="button"
          onClick={() => setSubTab('dealers')}
          className={`py-3.5 text-center text-xs font-bold transition sm:text-sm ${
            subTab === 'dealers'
              ? 'border-b-2 border-[#FA3C00] text-[#FA3C00]'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          Mes concessionnaires
        </button>
      </div>

      {subTab === 'searches' ? (
        searches.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
              <BellRing className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-white">3 étapes pour une meilleure recherche</h2>
            <ol className="mx-auto mt-3 max-w-xl space-y-1.5 text-xs leading-relaxed text-gray-300">
              <li>1. Choisissez les critères que votre prochain véhicule doit posséder et lancez la recherche.</li>
              <li>2. Enregistrez vos résultats en cliquant sur « Enregistrer la recherche ».</li>
              <li>3. Vous trouverez ici vos recherches et serez informé(e) des nouvelles offres.</li>
            </ol>
            <Link
              to="/recherche"
              className="mt-6 inline-block rounded-lg bg-[#FA3C00] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#e03600]"
            >
              Rechercher maintenant
            </Link>
          </div>
        ) : (
          <div className="space-y-3 p-5 sm:p-6">
            {searches.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4"
              >
                <Link
                  to={`/recherche?${new URLSearchParams(s.filters_json).toString()}`}
                  className="text-sm font-bold text-white hover:text-[#FA3C00]"
                >
                  {s.name}
                </Link>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/recherche?${new URLSearchParams(s.filters_json).toString()}`}
                    className="rounded-lg bg-[#23252C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2B2D35]"
                  >
                    Relancer
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDeleteSearch(s.id)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/15 hover:text-red-400"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <div className="pt-2">
              <Link
                to="/recherche"
                className="inline-block rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white hover:bg-[#e03600]"
              >
                Nouvelle recherche
              </Link>
            </div>
          </div>
        )
      ) : (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
            <UserCheck className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-extrabold text-white">
            Intéressé(e) par les offres de certains concessionnaires ?
          </h2>
          <ol className="mx-auto mt-3 max-w-xl space-y-1.5 text-xs leading-relaxed text-gray-300">
            <li>1. Recherchez un véhicule (sélectionnez « Concessionnaire » comme vendeur).</li>
            <li>2. Consultez les offres des concessionnaires certifiés qui vous intéressent.</li>
            <li>3. Retrouvez ici, dans la section « Mes concessionnaires », tous les vendeurs que vous suivez.</li>
          </ol>
          <Link
            to="/recherche?account_type=concessionnaire"
            className="mt-6 inline-block rounded-lg bg-[#FA3C00] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#e03600]"
          >
            Rechercher maintenant
          </Link>
        </div>
      )}
    </div>
  );
}
