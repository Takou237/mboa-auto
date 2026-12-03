import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { EXTERIOR_COLORS } from '../../data/vehicleEquipmentCatalog';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';

interface AddParkVehicleModalProps {
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function AddParkVehicleModal({ onClose, onCreated }: AddParkVehicleModalProps) {
  const { meta } = useApp();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [showAllColors, setShowAllColors] = useState(false);

  const [brandName, setBrandName] = useState('');
  const [modelName, setModelName] = useState('');
  const [year, setYear] = useState('2019');
  const [fuelType, setFuelType] = useState('essence');
  const [transmission, setTransmission] = useState('automatique');
  const [plateNumber, setPlateNumber] = useState('');
  const [color, setColor] = useState('');
  const [mileageKm, setMileageKm] = useState('');
  const [insuranceExpiresAt, setInsuranceExpiresAt] = useState('');
  const [techVisitExpiresAt, setTechVisitExpiresAt] = useState('');
  const [vignetteExpiresAt, setVignetteExpiresAt] = useState('');
  const [nextOilDate, setNextOilDate] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const brands = meta?.brands ?? [];
  const matchedBrand = brands.find((b) => b.name.toLowerCase() === brandName.toLowerCase());
  const models = matchedBrand?.car_models ?? [];

  const visibleColors = showAllColors ? EXTERIOR_COLORS : EXTERIOR_COLORS.slice(0, 4);

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('brand_name', brandName.trim());
      fd.append('model_name', modelName.trim());
      if (year) fd.append('year', year);
      fd.append('fuel_type', fuelType);
      fd.append('transmission', transmission);
      if (plateNumber.trim()) fd.append('plate_number', plateNumber.trim());
      if (color) fd.append('color', color);
      fd.append('mileage_km', mileageKm || '0');
      if (insuranceExpiresAt) fd.append('insurance_expires_at', insuranceExpiresAt);
      if (techVisitExpiresAt) fd.append('technical_visit_expires_at', techVisitExpiresAt);
      if (vignetteExpiresAt) fd.append('vignette_expires_at', vignetteExpiresAt);
      if (nextOilDate) fd.append('next_oil_change_date', nextOilDate);
      if (photoFile) fd.append('photo', photoFile);

      await apiRequest('/park/vehicles', { method: 'POST', body: fd });
      await onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’ajout du véhicule.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  const Stepper = () => (
    <div className="mb-6 flex items-center justify-between px-4">
      {[
        { num: 1, label: 'Véhicule' },
        { num: 2, label: 'Couleur' },
        { num: 3, label: 'Profil' },
      ].map((item, idx) => {
        const active = step === item.num;
        const done = step > item.num;
        return (
          <div key={item.num} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold ${
                  done
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : active
                      ? 'border-emerald-400 text-emerald-400'
                      : 'border-gray-500 text-gray-500'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : null}
              </div>
              <span className={`text-[11px] ${active || done ? 'font-bold text-white' : 'text-gray-400'}`}>
                {item.label}
              </span>
            </div>
            {idx < 2 && (
              <div className={`mx-2 mb-4 h-0.5 flex-1 ${done ? 'bg-emerald-500' : 'bg-[#353844]'}`} />
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-white">Ajouter mon véhicule</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-[#2B2D35] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 0 && (
          <div className="space-y-5">
            <ul className="space-y-3 text-xs leading-relaxed text-gray-200">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <span>Ne manquez plus aucune échéance : assurance, visite technique, vignette et vidange.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <span>Toutes les données du véhicule en un coup d’œil avec son code unique Mon Parc.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <span>Suivez vos devis, constats, dépenses et mettez en vente avec historique vérifié.</span>
              </li>
            </ul>

            <p className="text-xs leading-relaxed text-gray-400">
              <strong className="text-white">Nous vous informons des alertes et échéances importantes.</strong>{' '}
              Vous pouvez gérer vos notifications à tout moment depuis votre espace client.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-purple-500 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg bg-[#FA3C00] py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <Stepper />
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">Marque *</label>
                <input
                  type="text"
                  list="park-brands-list"
                  placeholder="Ex: Toyota, BMW, Mercedes..."
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className={inputClass}
                />
                <datalist id="park-brands-list">
                  {brands.map((b) => (
                    <option key={b.id} value={b.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">Modèle *</label>
                <input
                  type="text"
                  list="park-models-list"
                  placeholder="Ex: RAV4, Corolla, X5..."
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className={inputClass}
                />
                <datalist id="park-models-list">
                  {models.map((m) => (
                    <option key={m.id} value={m.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Année</label>
                  <input
                    type="number"
                    min={1980}
                    max={2027}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Immatriculation</label>
                  <input
                    type="text"
                    placeholder="Ex: LT 458 AB"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Carburant</label>
                  <select
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    className={inputClass}
                  >
                    <option value="essence">Essence</option>
                    <option value="diesel">Diesel</option>
                    <option value="hybride">Hybride</option>
                    <option value="electrique">Électrique</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Transmission</label>
                  <select
                    value={transmission}
                    onChange={(e) => setTransmission(e.target.value)}
                    className={inputClass}
                  >
                    <option value="automatique">Automatique</option>
                    <option value="manuelle">Manuelle</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="rounded-lg border border-purple-500 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
              >
                Retour
              </button>
              <button
                type="button"
                disabled={!brandName.trim() || !modelName.trim()}
                onClick={() => setStep(2)}
                className="rounded-lg bg-[#FA3C00] py-2.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-45"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <Stepper />
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-gray-200">Couleur extérieure</p>
              {visibleColors.map((c) => {
                const selected = color === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-xs transition ${
                      selected
                        ? 'border-purple-500 bg-purple-500/15 font-bold text-white'
                        : 'border-[#353844] bg-[#16171C] text-gray-200 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        checked={selected}
                        onChange={() => setColor(c.name)}
                        className="accent-purple-500"
                      />
                      <span>{c.name}</span>
                    </div>
                    <span
                      className="h-6 w-6 rounded border border-white/20"
                      style={{ backgroundColor: c.hex }}
                    />
                  </button>
                );
              })}

              {!showAllColors && (
                <button
                  type="button"
                  onClick={() => setShowAllColors(true)}
                  className="w-full rounded-xl border border-purple-500/70 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
                >
                  + Afficher plus de couleurs
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-purple-500 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-lg bg-[#FA3C00] py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <Stepper />
            <div className="space-y-3.5">
              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-400">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">
                  <span className="text-[#FA3C00]">*</span> Kilométrage actuel (km)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Ex: 85000"
                  value={mileageKm}
                  onChange={(e) => setMileageKm(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Fin Assurance</label>
                  <input
                    type="date"
                    value={insuranceExpiresAt}
                    onChange={(e) => setInsuranceExpiresAt(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Fin Visite technique</label>
                  <input
                    type="date"
                    value={techVisitExpiresAt}
                    onChange={(e) => setTechVisitExpiresAt(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Fin Vignette</label>
                  <input
                    type="date"
                    value={vignetteExpiresAt}
                    onChange={(e) => setVignetteExpiresAt(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-200">Prochaine vidange</label>
                  <input
                    type="date"
                    value={nextOilDate}
                    onChange={(e) => setNextOilDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-gray-200">Photo du véhicule</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  className="text-xs text-gray-300"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg border border-purple-500 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-500/15"
              >
                Retour
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSubmit}
                className="rounded-lg bg-[#FA3C00] py-2.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-50"
              >
                {saving ? 'Ajout...' : 'Ajouter'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
