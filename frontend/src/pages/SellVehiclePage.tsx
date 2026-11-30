import { Upload } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Vehicle } from '../types';

export function SellVehiclePage() {
  const { lang, meta, token, setAuthModalOpen } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    vehicle_type: 'car',
    brand_id: '',
    car_model_id: '',
    title: '',
    price_fcfa: '',
    year: '2019',
    mileage_km: '',
    fuel_type: 'essence',
    transmission: 'automatique',
    body_type: 'suv',
    power_hp: '',
    color: '',
    condition: 'occasion_cameroun',
    city: 'Douala',
    neighborhood: '',
    description: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedBrand = meta?.brands.find((b) => String(b.id) === form.brand_id);
  const models = selectedBrand?.car_models ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalOpen(true);
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '') fd.append(k, v);
      });
      files.forEach((file) => fd.append('images[]', file));

      const res = await apiRequest<{ vehicle: Vehicle }>('/vehicles', {
        method: 'POST',
        body: fd,
      });

      navigate(`/vehicule/${res.vehicle.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-extrabold text-[#191919]">
          {lang === 'fr' ? 'Déposer une annonce gratuite' : 'Post a free vehicle listing'}
        </h1>
        <p className="mt-1 text-sm text-[#5C626B]">
          {lang === 'fr'
            ? 'Vendez votre véhicule rapidement à des acheteurs sérieux partout au Cameroun.'
            : 'Sell your vehicle fast to serious buyers across Cameroon.'}
        </p>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Catégorie</label>
              <select
                value={form.vehicle_type}
                onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="car">Voiture</option>
                <option value="pickup">4x4 & Pick-up</option>
                <option value="moto">Moto</option>
                <option value="utility">Utilitaire</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Origine / État</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {meta?.conditions.map((c) => (
                  <option key={c.value} value={c.value}>{c.label_fr}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Marque *</label>
              <select
                required
                value={form.brand_id}
                onChange={(e) => setForm({ ...form, brand_id: e.target.value, car_model_id: '' })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Choisir une marque</option>
                {meta?.brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Modèle *</label>
              <select
                required
                value={form.car_model_id}
                disabled={!form.brand_id}
                onChange={(e) => setForm({ ...form, car_model_id: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
              >
                <option value="">Choisir un modèle</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C626B]">Titre de l’annonce *</label>
            <input
              type="text"
              required
              placeholder="Ex: Toyota RAV4 Limited 2020 - Dédouané"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Prix (FCFA) *</label>
              <input
                type="number"
                required
                min={100000}
                placeholder="8500000"
                value={form.price_fcfa}
                onChange={(e) => setForm({ ...form, price_fcfa: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Année *</label>
              <input
                type="number"
                required
                min={1980}
                max={2027}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Kilométrage (km) *</label>
              <input
                type="number"
                required
                min={0}
                placeholder="75000"
                value={form.mileage_km}
                onChange={(e) => setForm({ ...form, mileage_km: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Carburant</label>
              <select
                value={form.fuel_type}
                onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {meta?.fuel_types.map((f) => (
                  <option key={f.value} value={f.value}>{f.label_fr}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Boîte de vitesses</label>
              <select
                value={form.transmission}
                onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {meta?.transmissions.map((t) => (
                  <option key={t.value} value={t.value}>{t.label_fr}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Carrosserie</label>
              <select
                value={form.body_type}
                onChange={(e) => setForm({ ...form, body_type: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {meta?.body_types.map((b) => (
                  <option key={b.value} value={b.value}>{b.label_fr}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Ville *</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {meta?.cities.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5C626B]">Quartier</label>
              <input
                type="text"
                placeholder="Ex: Bonapriso, Bastos..."
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C626B]">Description</label>
            <textarea
              rows={4}
              placeholder="État général, entretien, documents (carte grise, visite technique, dédouanement)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C626B]">Photos du véhicule (jusqu'à 8)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-6 text-center hover:border-[#FA3C00]">
              <Upload className="h-6 w-6 text-[#FA3C00]" />
              <span className="mt-2 text-xs font-semibold text-[#191919]">
                {files.length > 0
                  ? `${files.length} photo(s) sélectionnée(s)`
                  : 'Cliquez pour ajouter des photos (JPG, PNG)'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 8))}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#FA3C00] py-3 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-60"
          >
            {submitting
              ? 'Publication en cours...'
              : token
                ? 'Publier l’annonce gratuitement'
                : 'Se connecter et publier l’annonce'}
          </button>
        </form>
      </div>
    </div>
  );
}
