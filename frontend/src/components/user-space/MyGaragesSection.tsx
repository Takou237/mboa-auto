import { CheckCircle2, Clock, Edit3, ExternalLink, FileText, MapPin, Phone, Plus, Trash2, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api';
import { getWorkCategoryLabel } from '../../lib/userSpace';
import type { Garage } from '../../types';
import { AddGarageModal } from '../AddGarageModal';

interface MyGaragesSectionProps {
  garages: Garage[];
  onRefresh: () => void;
  onOpenQuotes: () => void;
}

export function MyGaragesSection({ garages, onRefresh, onOpenQuotes }: MyGaragesSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGarage, setEditingGarage] = useState<Garage | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Supprimer définitivement ce garage ?')) return;
    setDeletingId(id);
    try {
      await apiRequest(`/garages/${id}`, { method: 'DELETE' });
      onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">Mes Garages ({garages.length})</h1>
          <p className="text-xs text-gray-400">
            Gérez vos ateliers, modifiez vos informations et répondez aux demandes de devis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenQuotes}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3.5 py-2 text-xs font-bold text-white hover:border-[#FA3C00]"
          >
            <FileText className="h-3.5 w-3.5 text-[#FA3C00]" />
            Gérer les devis
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingGarage(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93400]"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter un garage
          </button>
        </div>
      </div>

      {garages.length === 0 ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#16171C] p-10 text-center">
          <Wrench className="mx-auto h-10 w-10 text-gray-600" />
          <p className="mt-3 text-sm font-bold text-white">Vous n’avez pas encore enregistré de garage.</p>
          <button
            type="button"
            onClick={() => {
              setEditingGarage(null);
              setModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter mon premier garage
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {garages.map((g) => {
            const photo = g.photo_path || g.garage_photo_path;
            const specs = g.specialties || g.garage_specialties || [];
            return (
              <div
                key={g.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#2B2D35] bg-[#16171C]"
              >
                <div>
                  <div className="relative h-36 bg-[#111215]">
                    {photo ? (
                      <img src={photo} alt={g.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-600">
                        <Wrench className="h-9 w-9" />
                      </div>
                    )}
                    {g.is_verified && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Vérifié
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="text-base font-extrabold text-white">{g.name || g.company_name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                      <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
                      {g.city}
                      {(g.address || g.garage_address) ? ` — ${g.address || g.garage_address}` : ''}
                    </p>
                    {g.opening_hours && (
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-400">
                        <Clock className="h-3.5 w-3.5" />
                        {g.opening_hours}
                      </p>
                    )}
                    {g.phone && (
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-400">
                        <Phone className="h-3.5 w-3.5" />
                        {g.phone}
                      </p>
                    )}
                    {specs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {specs.map((sp) => (
                          <span key={sp} className="rounded bg-[#23252C] px-2 py-0.5 text-[10px] font-semibold text-gray-300">
                            {getWorkCategoryLabel(sp)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B2D35] bg-[#121316] px-4 py-3">
                  <Link
                    to={`/garages/${g.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FA3C00] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Voir la fiche publique
                  </Link>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGarage(g);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-2.5 py-1.5 text-xs font-semibold text-gray-200 hover:border-[#FA3C00]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === g.id}
                      onClick={() => handleDelete(g.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddGarageModal
        open={modalOpen}
        garageToEdit={editingGarage}
        onClose={() => setModalOpen(false)}
        onSaved={() => onRefresh()}
      />
    </div>
  );
}
