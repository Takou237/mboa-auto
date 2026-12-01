import { Plus, Trash2, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import { DARK_INPUT_CLS, getWorkCategoryLabel, WORK_CATEGORIES } from '../../lib/userSpace';
import type { ParkVehicle, WorkOrder } from '../../types';

export function WorksSection() {
  const [works, setWorks] = useState<WorkOrder[]>([]);
  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    park_vehicle_id: '',
    category: 'mecanique',
    title: '',
    description: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (vehicleFilter) params.set('park_vehicle_id', vehicleFilter);

      const [wRes, vRes] = await Promise.all([
        apiRequest<{ works: WorkOrder[] }>(`/works?${params.toString()}`),
        apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles'),
      ]);
      setWorks(wRes.works);
      setVehicles(vRes.vehicles);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, vehicleFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/works', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        park_vehicle_id: form.park_vehicle_id ? Number(form.park_vehicle_id) : null,
      }),
    });
    setShowAdd(false);
    setForm({ park_vehicle_id: '', category: 'mecanique', title: '', description: '' });
    loadData();
  };

  const updateStatus = async (work: WorkOrder, status: WorkOrder['progress_status']) => {
    await apiRequest(`/works/${work.id}`, {
      method: 'PUT',
      body: JSON.stringify({ progress_status: status }),
    });
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce travail ?')) return;
    await apiRequest(`/works/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white">Travaux & Interventions</h2>
          <p className="text-xs text-[#9CA3AF]">
            Suivez les interventions par catégorie (Carrosserie, Pneus, Mécanique...) issues de vos devis validés ou ajoutées manuellement.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#e03600]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un travail
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Titre *</label>
              <input
                type="text"
                required
                placeholder="Ex: Changement 4 pneus"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Catégorie *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={DARK_INPUT_CLS}
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Véhicule</label>
              <select
                value={form.park_vehicle_id}
                onChange={(e) => setForm({ ...form, park_vehicle_id: e.target.value })}
                className={DARK_INPUT_CLS}
              >
                <option value="">Tous / Non précisé</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand_name} {v.model_name} ({v.vehicle_code})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            rows={2}
            placeholder="Détails..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={DARK_INPUT_CLS}
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white">
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('')}
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            categoryFilter === '' ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
          }`}
        >
          Toutes catégories
        </button>
        {WORK_CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategoryFilter(c.value)}
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              categoryFilter === c.value ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {vehicles.length > 0 && (
        <div className="max-w-xs">
          <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} className={DARK_INPUT_CLS}>
            <option value="">Tous les véhicules</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand_name} {v.model_name} ({v.vehicle_code})
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
      ) : works.length === 0 ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center">
          <Wrench className="mx-auto h-8 w-8 text-gray-600" />
          <p className="mt-2 text-sm text-[#9CA3AF]">Aucun travail trouvé pour ce filtre.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {works.map((w) => {
            const v = w.park_vehicle || w.parkVehicle;
            return (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold text-[#FA3C00]">
                      {getWorkCategoryLabel(w.category)}
                    </span>
                    {w.quote && (
                      <span className="text-xs font-semibold text-purple-300">
                        Devis {w.quote.quote_number} ({formatFcfa(w.quote.total_fcfa)})
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-white">{w.title}</h3>
                  {v && (
                    <p className="text-xs text-[#9CA3AF]">
                      {v.brand_name} {v.model_name} ({v.vehicle_code})
                    </p>
                  )}
                  {w.description && <p className="mt-1 text-xs text-gray-400">{w.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={w.progress_status}
                    onChange={(e) => updateStatus(w, e.target.value as WorkOrder['progress_status'])}
                    className="rounded-md border border-[#2B2D35] bg-[#141519] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <option value="planned">Planifié</option>
                    <option value="in_progress">En cours</option>
                    <option value="done">Terminé</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(w.id)}
                    className="rounded-md border border-red-500/30 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
