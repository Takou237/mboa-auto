import { CheckCircle2, FileText, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { DARK_INPUT_CLS, WORK_CATEGORIES } from '../lib/userSpace';
import type { Garage, ParkVehicle } from '../types';

interface RequestGarageQuoteModalProps {
  garage: Garage | null;
  parkVehicles: ParkVehicle[];
  onClose: () => void;
}

export function RequestGarageQuoteModal({ garage, parkVehicles, onClose }: RequestGarageQuoteModalProps) {
  const [parkVehicleId, setParkVehicleId] = useState('');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [workCategory, setWorkCategory] = useState('mecanique');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!garage) return;
    setParkVehicleId(parkVehicles[0]?.id ? String(parkVehicles[0].id) : '');
    setVehicleLabel('');
    setWorkCategory(garage.specialties?.[0] || garage.garage_specialties?.[0] || 'mecanique');
    setTitle('');
    setDescription('');
    setError('');
    setSuccess(false);
  }, [garage, parkVehicles]);

  if (!garage) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest(`/garages/${garage.id}/quote-request`, {
        method: 'POST',
        body: JSON.stringify({
          park_vehicle_id: parkVehicleId ? Number(parkVehicleId) : null,
          standalone_vehicle_label: !parkVehicleId ? (vehicleLabel.trim() || 'Véhicule client') : null,
          work_category: workCategory,
          title: title.trim(),
          description: description.trim() || null,
        }),
      });
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message || 'Impossible d’envoyer la demande de devis.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#2B2D35] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FA3C00]/15 text-[#FA3C00]">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-white">Demander un devis</h2>
              <p className="text-xs text-gray-400">
                Chez {garage.name || garage.company_name} ({garage.city})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-[#23252C] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="space-y-4 py-4 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-400" />
            <div>
              <p className="text-base font-extrabold text-white">Demande de devis envoyée !</p>
              <p className="mt-1 text-xs text-gray-400">
                Le garage a reçu votre demande. Vous pourrez consulter et valider le devis chiffré dans votre espace.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link
                to="/compte?tab=quotes"
                onClick={onClose}
                className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#D93400]"
              >
                Voir Mes Devis
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-gray-200"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Véhicule (Mon Parc)</label>
              <select
                value={parkVehicleId}
                onChange={(e) => setParkVehicleId(e.target.value)}
                className={DARK_INPUT_CLS}
              >
                <option value="">Autre véhicule (saisir manuellement)</option>
                {parkVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand_name} {v.model_name} ({v.vehicle_code})
                  </option>
                ))}
              </select>
            </div>

            {!parkVehicleId && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-300">Marque / Modèle du véhicule *</label>
                <input
                  type="text"
                  required
                  value={vehicleLabel}
                  onChange={(e) => setVehicleLabel(e.target.value)}
                  placeholder="Ex: Toyota Corolla 2018 — LT 123 AB"
                  className={DARK_INPUT_CLS}
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Catégorie de travaux *</label>
              <select
                value={workCategory}
                onChange={(e) => setWorkCategory(e.target.value)}
                className={DARK_INPUT_CLS}
              >
                {WORK_CATEGORIES.map((w) => (
                  <option key={w.value} value={w.value}>{w.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Objet du devis *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Révision complète + changement plaquettes avant"
                className={DARK_INPUT_CLS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Détails / Symptômes</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez le problème constaté ou les pièces à remplacer..."
                className={DARK_INPUT_CLS}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-[#2B2D35] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Envoyer la demande de devis
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
