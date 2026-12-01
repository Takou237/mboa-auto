import { ArrowLeft, ShieldCheck, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SearchableSelect } from '../components/SearchableSelect';
import { useApp } from '../context/AppContext';
import { getNeighborhoodsForCity } from '../data/cameroonLocations';
import { apiRequest } from '../lib/api';
import type { Vehicle } from '../types';

const VEHICLE_TYPE_OPTIONS = [
  { value: 'car', label: 'Voiture' },
  { value: 'pickup', label: '4x4 & Pick-up' },
  { value: 'moto', label: 'Moto' },
  { value: 'utility', label: 'Utilitaire' },
];

export function SellVehiclePage() {
  const { lang, meta, token, setAuthModalOpen } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const parkVehicleId = searchParams.get('park_vehicle_id');

  const [form, setForm] = useState({
    vehicle_type: 'car',
    brand_id: '',
    car_model_id: '',
    title: [searchParams.get('brand_name'), searchParams.get('model_name'), searchParams.get('year')].filter(Boolean).join(' '),
    price_fcfa: '',
    year: searchParams.get('year') || '2019',
    mileage_km: searchParams.get('mileage_km') || '',
    fuel_type: searchParams.get('fuel_type') || 'essence',
    transmission: searchParams.get('transmission') || 'automatique',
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

  useEffect(() => {
    const brandName = searchParams.get('brand_name')?.toLowerCase();
    const modelName = searchParams.get('model_name')?.toLowerCase();
    if (!brandName || !meta?.brands) return;
    const matchedBrand = meta.brands.find((b) => b.name.toLowerCase() === brandName);
    if (!matchedBrand) return;
    const matchedModel = modelName
      ? matchedBrand.car_models?.find((m) => m.name.toLowerCase() === modelName)
      : undefined;
    setForm((prev) => ({
      ...prev,
      brand_id: prev.brand_id || String(matchedBrand.id),
      car_model_id: prev.car_model_id || (matchedModel ? String(matchedModel.id) : ''),
      vehicle_type: matchedModel?.vehicle_type || prev.vehicle_type,
    }));
  }, [meta?.brands, searchParams]);

  const selectedBrand = meta?.brands.find((b) => String(b.id) === form.brand_id);
  const models = useMemo(
    () =>
      (selectedBrand?.car_models ?? []).filter(
        (m) => !m.vehicle_type || m.vehicle_type === form.vehicle_type
      ),
    [selectedBrand, form.vehicle_type]
  );

  const conditionOptions = useMemo(
    () =>
      (
        meta?.conditions ?? [
          { value: 'occasion_cameroun', label_fr: 'Occasion Cameroun', label_en: 'Used in Cameroon' },
          { value: 'import_europe', label_fr: 'Arrivage / Import Europe', label_en: 'Europe Import' },
          { value: 'neuf', label_fr: 'Neuf (0 km)', label_en: 'New (0 km)' },
        ]
      ).map((c) => ({ value: c.value, label: lang === 'fr' ? c.label_fr : c.label_en })),
    [meta?.conditions, lang]
  );

  const brandOptions = useMemo(
    () =>
      (meta?.brands ?? [])
        .filter((b) =>
          (b.car_models ?? []).some((m) => !m.vehicle_type || m.vehicle_type === form.vehicle_type)
        )
        .map((b) => ({ value: String(b.id), label: b.name })),
    [meta?.brands, form.vehicle_type]
  );

  const modelOptions = useMemo(
    () => models.map((m) => ({ value: String(m.id), label: m.name })),
    [models]
  );

  const fuelOptions = useMemo(
    () =>
      (
        meta?.fuel_types ?? [
          { value: 'essence', label_fr: 'Essence', label_en: 'Petrol' },
          { value: 'diesel', label_fr: 'Diesel', label_en: 'Diesel' },
          { value: 'hybride', label_fr: 'Hybride', label_en: 'Hybrid' },
          { value: 'electrique', label_fr: 'Électrique', label_en: 'Electric' },
        ]
      ).map((f) => ({ value: f.value, label: lang === 'fr' ? f.label_fr : f.label_en })),
    [meta?.fuel_types, lang]
  );

  const transmissionOptions = useMemo(
    () =>
      (
        meta?.transmissions ?? [
          { value: 'automatique', label_fr: 'Automatique', label_en: 'Automatic' },
          { value: 'manuelle', label_fr: 'Manuelle', label_en: 'Manual' },
        ]
      ).map((t) => ({ value: t.value, label: lang === 'fr' ? t.label_fr : t.label_en })),
    [meta?.transmissions, lang]
  );

  const bodyTypeOptions = useMemo(
    () =>
      (
        meta?.body_types ?? [
          { value: 'suv', label_fr: 'SUV / 4x4', label_en: 'SUV / 4x4' },
          { value: 'berline', label_fr: 'Berline', label_en: 'Sedan' },
          { value: 'pickup', label_fr: 'Pick-up', label_en: 'Pick-up' },
          { value: 'citadine', label_fr: 'Citadine', label_en: 'City car' },
          { value: 'utilitaire', label_fr: 'Utilitaire', label_en: 'Utility' },
          { value: 'coupe', label_fr: 'Coupé / Sport', label_en: 'Coupe / Sport' },
          { value: 'moto', label_fr: 'Moto', label_en: 'Motorbike' },
        ]
      ).map((b) => ({ value: b.value, label: lang === 'fr' ? b.label_fr : b.label_en })),
    [meta?.body_types, lang]
  );

  const cityOptions = useMemo(
    () =>
      (
        meta?.cities.map((c) => c.name) ?? [
          'Douala',
          'Yaoundé',
          'Bafoussam',
          'Garoua',
          'Bamenda',
          'Limbé',
          'Kribi',
          'Ngaoundéré',
          'Maroua',
          'Bertoua',
          'Édéa',
          'Buea',
        ]
      ).map((name) => ({ value: name, label: name })),
    [meta?.cities]
  );

  const neighborhoodOptions = useMemo(
    () => getNeighborhoodsForCity(form.city).map((n) => ({ value: n, label: n })),
    [form.city]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    if (!form.brand_id || !form.car_model_id || !form.city) {
      setError('Veuillez sélectionner une marque, un modèle et une ville.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '') fd.append(k, v);
      });
      if (parkVehicleId) {
        fd.append('park_vehicle_id', parkVehicleId);
      }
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
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-300 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{lang === 'fr' ? 'Retour' : 'Back'}</span>
      </button>

      <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 shadow-lg sm:p-8">
        <h1 className="text-2xl font-extrabold text-white">
          {lang === 'fr' ? 'Déposer une annonce gratuite' : 'Post a free vehicle listing'}
        </h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          {lang === 'fr'
            ? 'Vendez votre véhicule rapidement à des acheteurs sérieux partout au Cameroun.'
            : 'Sell your vehicle fast to serious buyers across Cameroon.'}
        </p>

        {parkVehicleId && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Véhicule issu de votre Mon Parc : le badge « Historique suivi MboaAuto » sera automatiquement affiché sur votre annonce.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-400">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Catégorie</label>
              <SearchableSelect
                options={VEHICLE_TYPE_OPTIONS}
                value={form.vehicle_type}
                onChange={(val) => {
                  const nextType = val || 'car';
                  const defaultBodyByType: Record<string, string> = {
                    car: 'suv',
                    pickup: 'pickup',
                    moto: 'moto',
                    utility: 'utilitaire',
                  };
                  setForm({
                    ...form,
                    vehicle_type: nextType,
                    body_type: defaultBodyByType[nextType] || 'suv',
                    brand_id: '',
                    car_model_id: '',
                  });
                }}
                placeholder="Choisir une catégorie..."
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Origine / État</label>
              <SearchableSelect
                options={conditionOptions}
                value={form.condition}
                onChange={(val) => setForm({ ...form, condition: val || 'occasion_cameroun' })}
                placeholder="Choisir l'origine..."
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Marque *</label>
              <SearchableSelect
                required
                options={brandOptions}
                value={form.brand_id}
                onChange={(val) => setForm({ ...form, brand_id: val, car_model_id: '' })}
                placeholder="Rechercher une marque..."
                emptyText="Aucune marque trouvée"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Modèle *</label>
              <SearchableSelect
                required
                disabled={!form.brand_id}
                options={modelOptions}
                value={form.car_model_id}
                onChange={(val) => setForm({ ...form, car_model_id: val })}
                placeholder={form.brand_id ? 'Rechercher un modèle...' : "Choisissez d'abord une marque"}
                emptyText="Aucun modèle trouvé"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Titre de l’annonce *</label>
            <input
              type="text"
              required
              placeholder="Ex: Toyota RAV4 Limited 2020 - Dédouané"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Prix (FCFA) *</label>
              <input
                type="number"
                required
                min={100000}
                placeholder="8500000"
                value={form.price_fcfa}
                onChange={(e) => setForm({ ...form, price_fcfa: e.target.value })}
                className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Année *</label>
              <input
                type="number"
                required
                min={1980}
                max={2027}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Kilométrage (km) *</label>
              <input
                type="number"
                required
                min={0}
                placeholder="75000"
                value={form.mileage_km}
                onChange={(e) => setForm({ ...form, mileage_km: e.target.value })}
                className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Carburant</label>
              <SearchableSelect
                options={fuelOptions}
                value={form.fuel_type}
                onChange={(val) => setForm({ ...form, fuel_type: val || 'essence' })}
                placeholder="Carburant..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Boîte de vitesses</label>
              <SearchableSelect
                options={transmissionOptions}
                value={form.transmission}
                onChange={(val) => setForm({ ...form, transmission: val || 'automatique' })}
                placeholder="Transmission..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Carrosserie</label>
              <SearchableSelect
                options={bodyTypeOptions}
                value={form.body_type}
                onChange={(val) => setForm({ ...form, body_type: val || 'suv' })}
                placeholder="Carrosserie..."
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Ville *</label>
              <SearchableSelect
                required
                options={cityOptions}
                value={form.city}
                onChange={(val) => setForm({ ...form, city: val, neighborhood: '' })}
                placeholder="Rechercher une ville du Cameroun..."
                emptyText="Aucune ville trouvée"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Quartier</label>
              <SearchableSelect
                allowCustom
                options={neighborhoodOptions}
                value={form.neighborhood}
                onChange={(val) => setForm({ ...form, neighborhood: val })}
                placeholder={`Rechercher un quartier (${form.city || 'Cameroun'})...`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Description</label>
            <textarea
              rows={4}
              placeholder="État général, entretien, documents (carte grise, visite technique, dédouanement)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-[#2B2D35] bg-[#141519] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Photos du véhicule (jusqu'à 8)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#2B2D35] bg-[#141519] p-6 text-center transition hover:border-[#FA3C00]">
              <Upload className="h-6 w-6 text-[#FA3C00]" />
              <span className="mt-2 text-xs font-semibold text-gray-200">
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
