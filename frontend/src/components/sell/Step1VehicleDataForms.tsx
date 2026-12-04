import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  DOORS_OPTIONS,
  DRIVE_TYPE_OPTIONS,
  ECO_BADGES,
  EMISSION_CLASSES,
  MONTHS_FR,
  SLIDING_DOOR_OPTIONS,
  VEHICLE_TYPE_CONDITION_OPTIONS,
  getYearOptions,
} from '../../data/vehicleEquipmentCatalog';
import type { MetaFilters } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';

interface Step1Props {
  subStep: 1 | 2 | 3;
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  meta: MetaFilters | null;
  onNext: () => void;
  onBack: () => void;
}

export function Step1VehicleDataForms({
  subStep,
  draft,
  setDraft,
  meta,
  onNext,
  onBack,
}: Step1Props) {
  const years = useMemo(() => getYearOptions(new Date().getFullYear() + 1, 1900), []);

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  if (subStep === 1) {
    const isMoto = draft.vehicleType === 'moto';
    const isHeavy = draft.vehicleType === 'heavy_machinery';
    const bodyTypes = isHeavy
      ? meta?.heavy_machinery_body_types ?? [
          { value: 'pelle', label_fr: 'Pelle mécanique / Excavateur', label_en: 'Excavator' },
          { value: 'bulldozer', label_fr: 'Bulldozer', label_en: 'Bulldozer' },
          { value: 'chargeuse', label_fr: 'Chargeuse sur pneus', label_en: 'Wheel loader' },
          { value: 'grue', label_fr: 'Grue mobile / Télescopique', label_en: 'Mobile crane' },
          { value: 'compacteur', label_fr: 'Compacteur / Rouleau', label_en: 'Compactor' },
          { value: 'niveleuse', label_fr: 'Niveleuse (Grader)', label_en: 'Motor grader' },
          { value: 'chariot_elevateur', label_fr: 'Chariot élévateur', label_en: 'Forklift' },
          { value: 'engin_autre', label_fr: 'Autre engin lourd', label_en: 'Other' },
        ]
      : isMoto
        ? meta?.moto_body_types ?? [{ value: 'moto', label_fr: 'Moto classique', label_en: 'Motorcycle' }]
        : meta?.body_types ?? [
            { value: 'berline', label_fr: 'Berline', label_en: 'Sedan' },
            { value: 'suv', label_fr: 'SUV / 4x4', label_en: 'SUV / 4x4' },
            { value: 'pickup', label_fr: 'Pick-up', label_en: 'Pick-up' },
            { value: 'citadine', label_fr: 'Citadine', label_en: 'City car' },
            { value: 'utilitaire', label_fr: 'Utilitaire', label_en: 'Utility' },
            { value: 'coupe', label_fr: 'Coupé / Sport', label_en: 'Coupe' },
            { value: 'moto', label_fr: 'Moto', label_en: 'Moto' },
          ];

    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">1. Données du véhicule</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Données de base <span className="text-[#FA3C00]">( 1 / 3 )</span>
          </h1>
        </div>

        <div className="space-y-4 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Votre véhicule</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-300">
                <span className="text-[#FA3C00]">*</span> Marque
              </label>
              <input
                type="text"
                disabled
                value={draft.brandName || '—'}
                className="w-full rounded-lg border border-[#2B2D35] bg-[#1B1C22] px-3.5 py-2.5 text-sm text-gray-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-300">
                <span className="text-[#FA3C00]">*</span> Modèle
              </label>
              <input
                type="text"
                disabled
                value={draft.modelName || '—'}
                className="w-full rounded-lg border border-[#2B2D35] bg-[#1B1C22] px-3.5 py-2.5 text-sm text-gray-400"
              />
            </div>
          </div>

          <p className="text-[11px] text-gray-400">
            Pour modifier la « marque » ou le « modèle », vous devez{' '}
            <Link to="/vendre?mode=start" className="underline hover:text-white">
              créer une nouvelle annonce
            </Link>
            .
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Première inscription
            </label>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={draft.month}
                onChange={(e) => setDraft((p) => ({ ...p, month: e.target.value }))}
                className={inputClass}
              >
                {MONTHS_FR.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={draft.year}
                onChange={(e) => setDraft((p) => ({ ...p, year: e.target.value }))}
                className={inputClass}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> {isHeavy ? "Type d'engin" : 'Catégorie'}
            </label>
            <select
              value={draft.bodyType}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  bodyType: e.target.value as SellDraftData['bodyType'],
                }))
              }
              className={inputClass}
            >
              {bodyTypes.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label_fr}
                </option>
              ))}
            </select>
          </div>

          {isHeavy && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Heures moteur (h)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.operatingHours}
                  onChange={(e) => setDraft((p) => ({ ...p, operatingHours: e.target.value }))}
                  placeholder="ex. 3200"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Tonnage (tonnes)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={draft.operatingWeightTons}
                  onChange={(e) => setDraft((p) => ({ ...p, operatingWeightTons: e.target.value }))}
                  placeholder="ex. 20"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {!isMoto && !isHeavy && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Nombre de portes</label>
                <select
                  value={draft.doors}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, doors: e.target.value as SellDraftData['doors'] }))
                  }
                  className={inputClass}
                >
                  <option value="">Veuillez sélectionner</option>
                  {DOORS_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Porte coulissante</label>
                <select
                  value={draft.slidingDoor}
                  onChange={(e) => setDraft((p) => ({ ...p, slidingDoor: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">Veuillez sélectionner</option>
                  {SLIDING_DOOR_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Nombre de places</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={draft.seats}
                  onChange={(e) => setDraft((p) => ({ ...p, seats: e.target.value }))}
                  placeholder="ex. 5"
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-semibold text-gray-300 underline hover:text-white"
          >
            Retour
          </button>
          <button
            type="button"
            onClick={onNext}
            className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
          >
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  if (subStep === 2) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">1. Données du véhicule</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Propulsion et environnement <span className="text-[#FA3C00]">( 2 / 3 )</span>
          </h1>
        </div>

        <div className="space-y-4 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Motorisation & conduite</p>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Type de carburant
            </label>
            <select
              value={draft.fuelType}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  fuelType: e.target.value as SellDraftData['fuelType'],
                }))
              }
              className={inputClass}
            >
              <option value="essence">Essence</option>
              <option value="diesel">Diesel</option>
              <option value="hybride">Hybride</option>
              <option value="electrique">Électrique</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              Puissance du moteur
            </label>
            <div className="flex gap-2.5">
              <input
                type="number"
                min={1}
                value={draft.powerValue}
                onChange={(e) => setDraft((p) => ({ ...p, powerValue: e.target.value }))}
                placeholder="ex. 136"
                className={inputClass}
              />
              <select
                value={draft.powerUnit}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, powerUnit: e.target.value as 'ch' | 'kW' }))
                }
                className="w-24 rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2.5 text-sm text-white"
              >
                <option value="ch">ch</option>
                <option value="kW">kW</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              Cylindrée du moteur
            </label>
            <div className="relative">
              <input
                type="number"
                value={draft.displacementCc}
                onChange={(e) => setDraft((p) => ({ ...p, displacementCc: e.target.value }))}
                placeholder="ex. 1995"
                className={`${inputClass} pr-12`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                cm³
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Transmission</label>
            <select
              value={draft.transmission}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  transmission: e.target.value as SellDraftData['transmission'],
                }))
              }
              className={inputClass}
            >
              <option value="automatique">Automatique</option>
              <option value="manuelle">Manuelle</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
            <input
              type="checkbox"
              checked={draft.paddleShifters}
              onChange={(e) => setDraft((p) => ({ ...p, paddleShifters: e.target.checked }))}
              className="accent-purple-500"
            />
            <span>Palettes de changement de vitesse</span>
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Type de traction</label>
            <select
              value={draft.driveType}
              onChange={(e) => setDraft((p) => ({ ...p, driveType: e.target.value }))}
              className={inputClass}
            >
              <option value="">Veuillez sélectionner</option>
              {DRIVE_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Environnement et consommation</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Classe d’émission
              </label>
              <select
                value={draft.emissionClass}
                onChange={(e) => setDraft((p) => ({ ...p, emissionClass: e.target.value }))}
                className={inputClass}
              >
                <option value="">Veuillez sélectionner</option>
                {EMISSION_CLASSES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Badge environnemental
              </label>
              <select
                value={draft.ecoBadge}
                onChange={(e) => setDraft((p) => ({ ...p, ecoBadge: e.target.value }))}
                className={inputClass}
              >
                <option value="">Veuillez sélectionner</option>
                {ECO_BADGES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
            <input
              type="checkbox"
              checked={draft.particulateFilter}
              onChange={(e) => setDraft((p) => ({ ...p, particulateFilter: e.target.checked }))}
              className="accent-purple-500"
            />
            <span>Filtre à particules</span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
            <input
              type="checkbox"
              checked={draft.startStop}
              onChange={(e) => setDraft((p) => ({ ...p, startStop: e.target.checked }))}
              className="accent-purple-500"
            />
            <span>Système de démarrage/arrêt (Start & Stop)</span>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Consommation (combinée)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={draft.consumptionCombined}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, consumptionCombined: e.target.value }))
                  }
                  placeholder="ex. 6.5"
                  className={`${inputClass} pr-16`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  l/100 km
                </span>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Consommation (urbaine)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={draft.consumptionUrban}
                  onChange={(e) => setDraft((p) => ({ ...p, consumptionUrban: e.target.value }))}
                  placeholder="ex. 8.0"
                  className={`${inputClass} pr-16`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  l/100 km
                </span>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Consommation (extra-urbaine)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={draft.consumptionExtra}
                  onChange={(e) => setDraft((p) => ({ ...p, consumptionExtra: e.target.value }))}
                  placeholder="ex. 5.5"
                  className={`${inputClass} pr-16`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  l/100 km
                </span>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Émissions de CO₂ (combinées)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={draft.co2Emission}
                  onChange={(e) => setDraft((p) => ({ ...p, co2Emission: e.target.value }))}
                  placeholder="ex. 142"
                  className={`${inputClass} pr-12`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  g/km
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-semibold text-gray-300 underline hover:text-white"
          >
            Retour
          </button>
          <button
            type="button"
            onClick={onNext}
            className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
          >
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <p className="text-xs font-semibold text-gray-400">1. Données du véhicule</p>
        <h1 className="mt-1 text-2xl font-extrabold text-white">
          État et inspection <span className="text-[#FA3C00]">( 3 / 3 )</span>
        </h1>
      </div>

      <div className="space-y-4 border-t border-[#2B2D35] pt-5">
        <p className="text-xs font-extrabold text-white">Historique du véhicule</p>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">
            <span className="text-[#FA3C00]">*</span> Kilométrage
          </label>
          <div className="relative">
            <input
              type="number"
              min={0}
              value={draft.mileageKm}
              onChange={(e) => setDraft((p) => ({ ...p, mileageKm: e.target.value }))}
              placeholder="ex. 55 000"
              className={`${inputClass} pr-12`}
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
              km
            </span>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">Type de véhicule</label>
          <select
            value={draft.condition}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                condition: e.target.value as SellDraftData['condition'],
              }))
            }
            className={inputClass}
          >
            {VEHICLE_TYPE_CONDITION_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">
            Nombre de propriétaires du véhicule
          </label>
          <select
            value={draft.ownersCount}
            onChange={(e) => setDraft((p) => ({ ...p, ownersCount: e.target.value }))}
            className={inputClass}
          >
            <option value="">Veuillez sélectionner</option>
            <option value="1">1ère main</option>
            <option value="2">2 propriétaires</option>
            <option value="3">3 propriétaires</option>
            <option value="4+">4 ou plus</option>
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Voiture endommagée
            </label>
            <select
              value={draft.damagedVehicle}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  damagedVehicle: e.target.value as SellDraftData['damagedVehicle'],
                }))
              }
              className={inputClass}
            >
              <option value="non">Non</option>
              <option value="oui">Oui</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              Véhicule accidenté
            </label>
            <select
              value={draft.accidentVehicle}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  accidentVehicle: e.target.value as SellDraftData['accidentVehicle'],
                }))
              }
              className={inputClass}
            >
              <option value="non">Non</option>
              <option value="oui">Oui</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">En état de marche</label>
          <select
            value={draft.drivable}
            onChange={(e) =>
              setDraft((p) => ({ ...p, drivable: e.target.value as 'oui' | 'non' }))
            }
            className={inputClass}
          >
            <option value="oui">Oui</option>
            <option value="non">Non</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
          <input
            type="checkbox"
            checked={draft.nonSmoker}
            onChange={(e) => setDraft((p) => ({ ...p, nonSmoker: e.target.checked }))}
            className="accent-purple-500"
          />
          <span>Véhicule non-fumeur</span>
        </label>
      </div>

      <div className="space-y-4 border-t border-[#2B2D35] pt-5">
        <p className="text-xs font-extrabold text-white">Maintenance et inspection</p>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">
            Visite technique valable jusqu’au
          </label>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={draft.huMonth}
              onChange={(e) => setDraft((p) => ({ ...p, huMonth: e.target.value }))}
              className={inputClass}
            >
              <option value="">Mois (1 - 12)</option>
              {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={draft.huYear}
              onChange={(e) => setDraft((p) => ({ ...p, huYear: e.target.value }))}
              className={inputClass}
            >
              <option value="">Année</option>
              {['2025', '2026', '2027', '2028', '2029'].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
          <input
            type="checkbox"
            checked={draft.fullServiceHistory}
            onChange={(e) => setDraft((p) => ({ ...p, fullServiceHistory: e.target.checked }))}
            className="accent-purple-500"
          />
          <span>Historique d’entretien complet</span>
        </label>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200">
          <input
            type="checkbox"
            checked={draft.warranty}
            onChange={(e) => setDraft((p) => ({ ...p, warranty: e.target.checked }))}
            className="accent-purple-500"
          />
          <span>Garantie / Garantie du fabricant</span>
        </label>
      </div>

      <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-gray-300 underline hover:text-white"
        >
          Retour
        </button>
        <button
          type="button"
          onClick={onNext}
          className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
        >
          Prêt
        </button>
      </div>
    </div>
  );
}
