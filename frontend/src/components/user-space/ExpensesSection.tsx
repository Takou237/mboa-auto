import { AlertTriangle, Fuel, Plus, Trash2, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { formatFcfa, formatKm } from '../../lib/format';
import { DARK_INPUT_CLS, EXPENSE_CATEGORIES, getExpenseCategoryLabel } from '../../lib/userSpace';
import type { Expense, ParkVehicle } from '../../types';

interface FuelStats {
  avg_l_per_100km: number | null;
  latest_l_per_100km: number | null;
  overconsumption_alert: boolean;
}

export function ExpensesSection() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState({ total_all_fcfa: 0, total_month_fcfa: 0, count: 0 });
  const [fuelStats, setFuelStats] = useState<FuelStats>({
    avg_l_per_100km: null,
    latest_l_per_100km: null,
    overconsumption_alert: false,
  });
  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    park_vehicle_id: '',
    category: 'carburant',
    title: '',
    amount_fcfa: '',
    liters: '',
    odometer_km: '',
    expense_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (vehicleFilter) params.set('park_vehicle_id', vehicleFilter);
      if (categoryFilter) params.set('category', categoryFilter);

      const [eRes, vRes] = await Promise.all([
        apiRequest<{ expenses: Expense[]; summary: typeof summary; fuel_stats?: FuelStats }>(`/expenses?${params.toString()}`),
        apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles'),
      ]);
      setExpenses(eRes.expenses);
      setSummary(eRes.summary);
      if (eRes.fuel_stats) setFuelStats(eRes.fuel_stats);
      setVehicles(vRes.vehicles);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [vehicleFilter, categoryFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/expenses', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        park_vehicle_id: form.park_vehicle_id ? Number(form.park_vehicle_id) : null,
        amount_fcfa: Number(form.amount_fcfa),
        liters: form.category === 'carburant' && form.liters ? Number(form.liters) : null,
        odometer_km: form.category === 'carburant' && form.odometer_km ? Number(form.odometer_km) : null,
      }),
    });
    setShowAdd(false);
    setForm({
      park_vehicle_id: '',
      category: 'carburant',
      title: '',
      amount_fcfa: '',
      liters: '',
      odometer_km: '',
      expense_date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer cette dépense ?')) return;
    await apiRequest(`/expenses/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white">Mes Dépenses</h2>
          <p className="text-xs text-[#9CA3AF]">
            Suivi de toutes vos dépenses automobiles (réparations, carburant, assurance, visite technique, vignette...).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#e03600]"
        >
          <Plus className="h-4 w-4" />
          Nouvelle dépense
        </button>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
          <p className="text-xs font-semibold text-[#9CA3AF]">Dépenses ce mois</p>
          <p className="mt-1 text-xl font-extrabold text-[#FA3C00]">{formatFcfa(summary.total_month_fcfa)}</p>
        </div>
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
          <p className="text-xs font-semibold text-[#9CA3AF]">Total cumulé</p>
          <p className="mt-1 text-xl font-extrabold text-white">{formatFcfa(summary.total_all_fcfa)}</p>
        </div>
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
          <p className="text-xs font-semibold text-[#9CA3AF]">Opérations</p>
          <p className="mt-1 text-xl font-extrabold text-white">{summary.count}</p>
        </div>
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
          <p className="flex items-center gap-1 text-xs font-semibold text-[#9CA3AF]">
            <Fuel className="h-3.5 w-3.5 text-[#FA3C00]" /> Conso. moyenne
          </p>
          <p className="mt-1 text-xl font-extrabold text-emerald-400">
            {fuelStats.avg_l_per_100km !== null ? `${fuelStats.avg_l_per_100km} L/100` : '—'}
          </p>
          {fuelStats.latest_l_per_100km !== null && (
            <p className="text-[11px] text-[#9CA3AF]">Dernier plein : {fuelStats.latest_l_per_100km} L/100km</p>
          )}
        </div>
      </div>

      {fuelStats.overconsumption_alert && (
        <div className="flex items-center gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 p-3 text-xs font-semibold text-orange-300">
          <AlertTriangle className="h-4 w-4 shrink-0 text-orange-400" />
          Surconsommation détectée sur le dernier plein ({fuelStats.latest_l_per_100km} L/100km vs moyenne{' '}
          {fuelStats.avg_l_per_100km} L/100km). Pensez à vérifier la pression des pneus ou les filtres.
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Libellé *</label>
              <input
                type="text"
                required
                placeholder="Ex: Plein carburant Total"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Montant (FCFA) *</label>
              <input
                type="number"
                required
                min={1}
                value={form.amount_fcfa}
                onChange={(e) => setForm({ ...form, amount_fcfa: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Date *</label>
              <input
                type="date"
                required
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Catégorie</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={DARK_INPUT_CLS}
              >
                {EXPENSE_CATEGORIES.map((c) => (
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
                <option value="">Non précisé</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand_name} {v.model_name} ({v.vehicle_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Note</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            {form.category === 'carburant' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Litres (pour calcul L/100km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    placeholder="Ex: 42.5"
                    value={form.liters}
                    onChange={(e) => setForm({ ...form, liters: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Kilométrage compteur (km)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Ex: 112450"
                    value={form.odometer_km}
                    onChange={(e) => setForm({ ...form, odometer_km: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </>
            )}
          </div>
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
      <div className="grid gap-3 sm:grid-cols-2">
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={DARK_INPUT_CLS}>
          <option value="">Toutes les catégories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} className={DARK_INPUT_CLS}>
          <option value="">Tous les véhicules</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand_name} {v.model_name} ({v.vehicle_code})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
      ) : expenses.length === 0 ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center">
          <Wallet className="mx-auto h-8 w-8 text-gray-600" />
          <p className="mt-2 text-sm text-[#9CA3AF]">Aucune dépense enregistrée.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#2B2D35] rounded-xl border border-[#2B2D35] bg-[#1C1D22]">
          {expenses.map((exp) => {
            const v = exp.park_vehicle || exp.parkVehicle;
            return (
              <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold text-gray-300">
                      {getExpenseCategoryLabel(exp.category)}
                    </span>
                    <span className="text-xs text-[#9CA3AF]">{exp.expense_date}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white">{exp.title}</p>
                  <p className="text-xs text-[#9CA3AF]">
                    {v ? `${v.brand_name} ${v.model_name} (${v.vehicle_code})` : ''}
                    {exp.liters ? ` • ${exp.liters} L` : ''}
                    {exp.odometer_km ? ` • ${formatKm(exp.odometer_km)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold text-white">{formatFcfa(exp.amount_fcfa)}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp.id)}
                    className="rounded-md border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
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
