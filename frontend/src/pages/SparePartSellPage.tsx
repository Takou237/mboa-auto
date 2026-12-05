import { ArrowLeft, ImagePlus, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { SparePart, SparePartMeta } from '../types';

export function SparePartSellPage() {
  const { user, token, setAuthModalOpen } = useApp();
  const navigate = useNavigate();

  const [meta, setMeta] = useState<SparePartMeta | null>(null);
  const [title, setTitle] = useState('');
  const [partType, setPartType] = useState('freinage');
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'moto' | 'utility' | 'heavy_machinery'>('car');
  const [manufacturer, setManufacturer] = useState('Bosch');
  const [oemReference, setOemReference] = useState('');
  const [compatibleBrands, setCompatibleBrands] = useState('');
  const [compatibleModels, setCompatibleModels] = useState('');
  const [condition, setCondition] = useState<'neuf' | 'occasion' | 'reconditionne'>('neuf');
  const [priceFcfa, setPriceFcfa] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [city, setCity] = useState(user?.city || 'Douala');
  const [neighborhood, setNeighborhood] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '+237 ');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<SparePartMeta>('/spare-parts/meta')
      .then(setMeta)
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalOpen(true);
      return;
    }

    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('part_type', partType);
      fd.append('vehicle_category', vehicleCategory);
      fd.append('manufacturer', manufacturer);
      if (oemReference) fd.append('oem_reference', oemReference);
      if (compatibleBrands) fd.append('compatible_brands', compatibleBrands);
      if (compatibleModels) fd.append('compatible_models', compatibleModels);
      fd.append('condition', condition);
      fd.append('price_fcfa', String(Number(priceFcfa) || 0));
      fd.append('quantity', String(Number(quantity) || 1));
      fd.append('city', city);
      if (neighborhood) fd.append('neighborhood', neighborhood);
      if (contactPhone) fd.append('contact_phone', contactPhone);
      if (description) fd.append('description', description);
      if (imageFile) fd.append('image', imageFile);

      const res = await apiRequest<{ spare_part: SparePart }>('/spare-parts', {
        method: 'POST',
        body: fd,
      });
      navigate(`/pieces-detachees/${res.spare_part.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#FA3C00]';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        to="/pieces-detachees"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-300 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour aux pièces détachées</span>
      </Link>

      <div className="rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FA3C00]/15 text-[#FA3C00]">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Vendre une pièce détachée</h1>
            <p className="text-xs text-gray-400">
              Publiez votre pièce détachée auprès de milliers d’automobilistes et garages au Cameroun.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Titre de l’annonce
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Jeu de plaquettes de frein avant Bosch Toyota RAV4"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Type de pièce
              </label>
              <select value={partType} onChange={(e) => setPartType(e.target.value)} className={inputClass}>
                {(meta?.part_types ?? [
                  { value: 'moteur', label_fr: 'Moteur & Allumage' },
                  { value: 'freinage', label_fr: 'Freinage' },
                  { value: 'suspension', label_fr: 'Suspension & Direction' },
                  { value: 'carrosserie', label_fr: 'Carrosserie' },
                  { value: 'electricite', label_fr: 'Électricité & Batterie' },
                  { value: 'filtration', label_fr: 'Filtration & Entretien' },
                  { value: 'pneumatiques', label_fr: 'Pneumatiques & Jantes' },
                  { value: 'transmission', label_fr: 'Transmission & Embrayage' },
                  { value: 'refroidissement', label_fr: 'Refroidissement & Clim' },
                  { value: 'eclairage', label_fr: 'Éclairage & Optiques' },
                ]).map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label_fr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Catégorie de véhicule
              </label>
              <select
                value={vehicleCategory}
                onChange={(e) => setVehicleCategory(e.target.value as 'car' | 'moto' | 'utility' | 'heavy_machinery')}
                className={inputClass}
              >
                <option value="car">Voiture</option>
                <option value="moto">Moto</option>
                <option value="utility">Utilitaire / Camion</option>
                <option value="heavy_machinery">Engin lourd / BTP</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Fabricant
              </label>
              <select
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className={inputClass}
              >
                {(meta?.manufacturers ?? [
                  { name: 'Bosch' },
                  { name: 'Valeo' },
                  { name: 'Brembo' },
                  { name: 'Monroe' },
                  { name: 'Mann-Filter' },
                  { name: 'Michelin' },
                  { name: 'Denso' },
                  { name: 'KYB' },
                  { name: 'NGK' },
                  { name: 'Origine OEM' },
                ]).map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Référence OEM</label>
              <input
                type="text"
                value={oemReference}
                onChange={(e) => setOemReference(e.target.value)}
                placeholder="ex. 0986479240"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">État</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as 'neuf' | 'occasion' | 'reconditionne')}
                className={inputClass}
              >
                <option value="neuf">Neuf</option>
                <option value="occasion">Occasion</option>
                <option value="reconditionne">Reconditionné</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Quantité disponible</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Marques compatibles (séparées par virgule)
              </label>
              <input
                type="text"
                value={compatibleBrands}
                onChange={(e) => setCompatibleBrands(e.target.value)}
                placeholder="ex. Toyota, Hyundai, Kia"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Modèles compatibles</label>
              <input
                type="text"
                value={compatibleModels}
                onChange={(e) => setCompatibleModels(e.target.value)}
                placeholder="ex. RAV4, Hilux, Tucson"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Prix (FCFA)
              </label>
              <input
                type="number"
                required
                min={500}
                value={priceFcfa}
                onChange={(e) => setPriceFcfa(e.target.value)}
                placeholder="ex. 35000"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Ville
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Quartier</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="ex. Ndokotti, Akwa"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              Téléphone / WhatsApp de contact
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+237 699 00 00 00"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Précisez la compatibilité, l'état, la garantie éventuelle..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Photo de la pièce</label>
            <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[#353844] bg-[#1B1C22] p-5 text-xs text-gray-300 hover:border-[#FA3C00]">
              <ImagePlus className="h-5 w-5 text-[#FA3C00]" />
              <span>{imageFile ? imageFile.name : 'Choisir une image (JPG, PNG, WEBP)'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="flex justify-end border-t border-[#2B2D35] pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#FA3C00] px-8 py-3 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
            >
              {saving ? 'Publication...' : 'Publier la pièce détachée'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
