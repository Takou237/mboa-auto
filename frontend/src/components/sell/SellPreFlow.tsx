import { Car, Check, CheckCircle2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DOORS_OPTIONS, MONTHS_FR, getYearOptions } from '../../data/vehicleEquipmentCatalog';
import { formatFcfa } from '../../lib/format';
import type { MetaFilters, User } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';
import { estimateVehiclePriceFcfa } from '../../types/sellFlow';
import { SearchableSelect } from '../SearchableSelect';

interface SellPreFlowProps {
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  meta: MetaFilters | null;
  user: User | null;
  isDirectSaleIntent?: boolean;
  onContinue: () => void;
}

export function SellPreFlow({
  draft,
  setDraft,
  meta,
  user,
  isDirectSaleIntent = false,
  onContinue,
}: SellPreFlowProps) {
  const [sellCategoryTab, setSellCategoryTab] = useState<'car' | 'moto' | 'heavy_machinery' | 'spare_part'>(() => {
    if (draft.vehicleType === 'moto') return 'moto';
    if (draft.vehicleType === 'heavy_machinery') return 'heavy_machinery';
    return 'car';
  });

  const allBrands = meta?.brands ?? [];
  const brands = useMemo(() => {
    if (sellCategoryTab === 'moto') {
      const motoBrands = allBrands.filter((b) => b.car_models?.some((m) => m.vehicle_type === 'moto'));
      return motoBrands.length > 0 ? motoBrands : allBrands;
    }
    if (sellCategoryTab === 'heavy_machinery') {
      const heavyBrands = allBrands.filter((b) =>
        b.car_models?.some((m) => m.vehicle_type === 'heavy_machinery')
      );
      return heavyBrands.length > 0 ? heavyBrands : allBrands;
    }
    return allBrands;
  }, [allBrands, sellCategoryTab]);

  const popularBrands = useMemo(
    () => (sellCategoryTab === 'car' ? brands.filter((b) => b.is_popular).slice(0, 6) : brands.slice(0, 6)),
    [brands, sellCategoryTab]
  );

  const selectedBrand = allBrands.find((b) => String(b.id) === draft.brandId);
  const models = useMemo(() => {
    const raw = selectedBrand?.car_models ?? [];
    if (sellCategoryTab === 'moto') {
      const filtered = raw.filter((m) => m.vehicle_type === 'moto');
      return filtered.length > 0 ? filtered : raw;
    }
    if (sellCategoryTab === 'heavy_machinery') {
      const filtered = raw.filter((m) => m.vehicle_type === 'heavy_machinery');
      return filtered.length > 0 ? filtered : raw;
    }
    return raw;
  }, [selectedBrand, sellCategoryTab]);

  const isHeavy = sellCategoryTab === 'heavy_machinery';
  const isMoto = sellCategoryTab === 'moto';
  const usageMetricFilled = isHeavy ? Boolean(draft.operatingHours || draft.mileageKm) : Boolean(draft.mileageKm);
  const canProceed = Boolean(draft.brandId && draft.carModelId && draft.year && usageMetricFilled);
  const estimatedPrice = canProceed ? estimateVehiclePriceFcfa(draft) : null;

  const progressPct = useMemo(() => {
    let score = 15;
    if (draft.brandId) score += 20;
    if (draft.carModelId) score += 20;
    if (draft.year && draft.month) score += 15;
    if (usageMetricFilled) score += 15;
    if (draft.powerValue) score += 15;
    return Math.min(92, score);
  }, [draft.brandId, draft.carModelId, draft.year, draft.month, usageMetricFilled, draft.powerValue]);

  const handleSelectSellType = (nextTab: 'car' | 'moto' | 'heavy_machinery' | 'spare_part') => {
    setSellCategoryTab(nextTab);
    if (nextTab === 'spare_part') return;
    setDraft((prev) => ({
      ...prev,
      vehicleType: nextTab,
      bodyType: nextTab === 'moto' ? 'moto' : nextTab === 'heavy_machinery' ? 'pelle' : 'berline',
      doors: nextTab === 'car' ? '4/5' : '',
      seats: nextTab === 'moto' ? '2' : nextTab === 'heavy_machinery' ? '1' : '5',
      fuelType: nextTab === 'heavy_machinery' ? 'diesel' : prev.fuelType,
      brandId: '',
      brandName: '',
      carModelId: '',
      modelName: '',
      titleSuffix: '',
    }));
  };

  const years = useMemo(() => getYearOptions(new Date().getFullYear(), 1900), []);

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  return (
    <div className="space-y-6">
      {/* Barre de progression & Estimation */}
      <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3">
            <Car className="h-5 w-5 shrink-0 text-gray-300" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#2B2D35]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold text-gray-300">Prix de votre véhicule</p>
            <p className="text-sm font-black text-[#FA3C00]">
              {estimatedPrice ? formatFcfa(estimatedPrice) : '--- FCFA'}
            </p>
            <p className="text-[10px] text-gray-400">(Calcul ci-dessous)</p>
          </div>
        </div>
      </div>

      {/* Formulaire principal */}
      <div className="rounded-2xl border border-[#2B2D35] bg-[#16171C] p-5 sm:p-8">
        <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
          {isDirectSaleIntent ? (
            <>
              Vente directe :
              <br />
              Vendez avec succès en moins de 24 heures
            </>
          ) : (
            'Vendez via une annonce sur le plus grand marché automobile du Cameroun'
          )}
        </h1>
        {!isDirectSaleIntent && (
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-gray-300 sm:text-sm">
            Proposez votre voiture à des milliers d’acheteurs potentiels. Prenez les rênes de la
            vente et utilisez vos talents de négociateur pour obtenir le meilleur prix !
          </p>
        )}

        <div className="my-6 border-t border-[#2B2D35]" />

        {/* Sélecteur dynamique par type de bien */}
        <div className="mb-6">
          <p className="mb-2.5 text-xs font-bold text-gray-200">Catégorie d’annonce</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { id: 'car' as const, label: 'Voiture / Pick-up' },
              { id: 'moto' as const, label: 'Moto / Scooter' },
              { id: 'heavy_machinery' as const, label: 'Engin lourd' },
              { id: 'spare_part' as const, label: 'Pièce détachée' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSellType(item.id)}
                className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition ${
                  sellCategoryTab === item.id
                    ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                    : 'border-[#353844] bg-[#1B1C22] text-gray-300 hover:border-gray-500'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {sellCategoryTab === 'spare_part' ? (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-6 text-center">
            <p className="text-base font-extrabold text-white">
              Formulaire dédié aux pièces détachées
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-gray-400">
              Publiez vos pièces détachées (moteur, freinage, suspension, carrosserie,
              pneumatiques) avec référence OEM, fabricant et compatibilité véhicules.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link
                to="/pieces-detachees/publier"
                className="rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white hover:bg-[#D93400]"
              >
                Publier une pièce détachée
              </Link>
              <button
                type="button"
                onClick={() => handleSelectSellType('car')}
                className="rounded-lg border border-[#353844] px-5 py-2 text-xs font-bold text-gray-200 hover:border-white"
              >
                Revenir aux véhicules
              </button>
            </div>
          </div>
        ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
          <div className="space-y-6">
            {/* Marques populaires */}
            <div>
              <p className="mb-2.5 text-xs font-bold text-gray-200">Marques populaires</p>
              <div className="grid grid-cols-3 gap-2.5">
                {popularBrands.map((brand) => {
                  const selected = String(brand.id) === draft.brandId;
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          brandId: String(brand.id),
                          brandName: brand.name,
                          carModelId: '',
                          modelName: '',
                        }))
                      }
                      className={`flex h-16 flex-col items-center justify-center rounded-lg border px-2 transition ${
                        selected
                          ? 'border-purple-500 bg-purple-500/15 text-white'
                          : 'border-[#353844] bg-[#1B1C22] text-gray-200 hover:border-gray-500'
                      }`}
                    >
                      {brand.logo_url ? (
                        <img
                          src={brand.logo_url}
                          alt={brand.name}
                          className="h-7 w-7 object-contain"
                        />
                      ) : null}
                      <span className="mt-1 text-[11px] font-bold">{brand.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Autres marques */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Toutes les marques</label>
              <div className="flex items-center gap-2.5">
                <SearchableSelect
                  value={draft.brandId}
                  onChange={(brandId) => {
                    const b = brands.find((item) => String(item.id) === brandId);
                    setDraft((prev) => ({
                      ...prev,
                      brandId,
                      brandName: b?.name || '',
                      carModelId: '',
                      modelName: '',
                    }));
                  }}
                  options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                  placeholder="Sélectionner une marque"
                  searchPlaceholder="Rechercher une marque..."
                  emptyLabel="Sélectionner une marque"
                  className={inputClass}
                />
                {draft.brandId && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
              </div>
            </div>

            {/* Modèle */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Modèle</label>
              <div className="flex items-center gap-2.5">
                <SearchableSelect
                  value={draft.carModelId}
                  disabled={!draft.brandId}
                  onChange={(carModelId) => {
                    const m = models.find((item) => String(item.id) === carModelId);
                    setDraft((prev) => ({
                      ...prev,
                      carModelId,
                      modelName: m?.name || '',
                      vehicleType: m?.vehicle_type || prev.vehicleType,
                      titleSuffix: m?.name || prev.titleSuffix,
                    }));
                  }}
                  options={models.map((m) => ({ value: String(m.id), label: m.name }))}
                  placeholder="Sélectionner un modèle"
                  searchPlaceholder="Rechercher un modèle..."
                  emptyLabel="Sélectionner un modèle"
                  className={inputClass}
                />
                {draft.carModelId && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
              </div>
            </div>

            {/* Première immatriculation */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Première immatriculation
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <select
                    value={draft.year}
                    onChange={(e) => setDraft((prev) => ({ ...prev, year: e.target.value }))}
                    className={inputClass}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                  {draft.year && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={draft.month}
                    onChange={(e) => setDraft((prev) => ({ ...prev, month: e.target.value }))}
                    className={inputClass}
                  >
                    {MONTHS_FR.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  {draft.month && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                </div>
              </div>
            </div>

            {/* Kilométrage ou Heures moteur */}
            {isHeavy ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Heures moteur (h)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="ex. 3200"
                    value={draft.operatingHours}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        operatingHours: e.target.value,
                        mileageKm: prev.mileageKm || '0',
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Type d’engin
                  </label>
                  <select
                    value={draft.bodyType}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        bodyType: e.target.value as SellDraftData['bodyType'],
                      }))
                    }
                    className={inputClass}
                  >
                    {(meta?.heavy_machinery_body_types ?? [
                      { value: 'pelle', label_fr: 'Pelle mécanique / Excavateur' },
                      { value: 'bulldozer', label_fr: 'Bulldozer' },
                      { value: 'chargeuse', label_fr: 'Chargeuse sur pneus' },
                      { value: 'grue', label_fr: 'Grue mobile / Télescopique' },
                      { value: 'compacteur', label_fr: 'Compacteur / Rouleau' },
                      { value: 'niveleuse', label_fr: 'Niveleuse (Grader)' },
                      { value: 'chariot_elevateur', label_fr: 'Chariot élévateur' },
                      { value: 'engin_autre', label_fr: 'Autre engin lourd' },
                    ]).map((bt) => (
                      <option key={bt.value} value={bt.value}>
                        {bt.label_fr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-200">Kilométrage</label>
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      min={0}
                      placeholder="ex. 55 000"
                      value={draft.mileageKm}
                      onChange={(e) => setDraft((prev) => ({ ...prev, mileageKm: e.target.value }))}
                      className={`${inputClass} pr-12`}
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      km
                    </span>
                  </div>
                  {draft.mileageKm && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                </div>
              </div>
            )}

            {/* Détails du modèle */}
            <div className="border-t border-[#2B2D35] pt-5">
              <h2 className="mb-4 text-sm font-extrabold text-white">Détails du modèle</h2>

              <div className="space-y-4">
                {!isMoto && !isHeavy && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-gray-200">Portes</label>
                    <div className="flex items-center gap-2.5">
                      <div className="grid flex-1 grid-cols-3 overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
                        {DOORS_OPTIONS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, doors: d }))}
                            className={`py-2.5 text-xs font-bold transition ${
                              draft.doors === d
                                ? 'border border-purple-500 bg-purple-500/15 text-white'
                                : 'text-gray-300 hover:bg-[#20222A]'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                      {draft.doors && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                    </div>
                  </div>
                )}

                {isMoto && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-gray-200">
                      Cylindrée (cm³)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="ex. 689"
                      value={draft.displacementCc}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, displacementCc: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                )}

                {isHeavy && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-gray-200">
                      Poids / Tonnage (tonnes)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      placeholder="ex. 20"
                      value={draft.operatingWeightTons}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, operatingWeightTons: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">Carburant</label>
                  <div className="flex items-center gap-2.5">
                    <select
                      value={draft.fuelType}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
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
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Performance (Puissance)
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min={1}
                      placeholder="ex. 136"
                      value={draft.powerValue}
                      onChange={(e) => setDraft((prev) => ({ ...prev, powerValue: e.target.value }))}
                      className={inputClass}
                    />
                    <select
                      value={draft.powerUnit}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          powerUnit: e.target.value as 'ch' | 'kW',
                        }))
                      }
                      className="w-24 rounded-lg border border-[#353844] bg-[#16171C] px-3 py-2.5 text-sm text-white outline-none"
                    >
                      <option value="ch">ch</option>
                      <option value="kW">kW</option>
                    </select>
                    {draft.powerValue && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Informations complémentaires */}
            <div className="border-t border-[#2B2D35] pt-5">
              <h2 className="mb-4 text-sm font-extrabold text-white">
                Informations complémentaires
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Votre voiture est-elle en état de marche et immatriculée ?
                  </label>
                  <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
                    {(['oui', 'non'] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, drivable: val }))}
                        className={`py-2.5 text-xs font-bold capitalize transition ${
                          draft.drivable === val
                            ? 'border border-purple-500 bg-purple-500/15 text-white'
                            : 'text-gray-300 hover:bg-[#20222A]'
                        }`}
                      >
                        {val === 'oui' ? 'Oui' : 'Non'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Type de vente ?
                  </label>
                  <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, sellerType: 'particulier' }))}
                      className={`py-2.5 text-xs font-bold transition ${
                        draft.sellerType === 'particulier'
                          ? 'border border-purple-500 bg-purple-500/15 text-white'
                          : 'text-gray-300 hover:bg-[#20222A]'
                      }`}
                    >
                      Privé
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, sellerType: 'commercial' }))}
                      className={`py-2.5 text-xs font-bold transition ${
                        draft.sellerType === 'commercial'
                          ? 'border border-purple-500 bg-purple-500/15 text-white'
                          : 'text-gray-300 hover:bg-[#20222A]'
                      }`}
                    >
                      Commercial / Concessionnaire
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Quand comptez-vous vendre votre voiture ?
                  </label>
                  <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
                    {[
                      { id: 'asap', label: 'Dès que possible' },
                      { id: 'months', label: 'Au cours des prochains mois' },
                      { id: 'unsure', label: 'Je ne sais pas encore' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            saleTiming: opt.id as SellDraftData['saleTiming'],
                          }))
                        }
                        className={`px-2 py-2.5 text-[11px] font-bold transition ${
                          draft.saleTiming === opt.id
                            ? 'border border-purple-500 bg-purple-500/15 text-white'
                            : 'text-gray-300 hover:bg-[#20222A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-gray-200">
                    Où souhaitez-vous vendre votre voiture ?
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={draft.city}
                      onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
                      className={inputClass}
                    >
                      {(
                        meta?.cities.map((c) => c.name) ?? [
                          'Douala',
                          'Yaoundé',
                          'Bafoussam',
                          'Garoua',
                          'Bamenda',
                          'Limbé',
                          'Kribi',
                        ]
                      ).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={draft.country}
                      onChange={(e) => setDraft((prev) => ({ ...prev, country: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                </div>

                {user && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-gray-200">
                      Enregistré comme
                    </label>
                    <input
                      type="text"
                      disabled
                      value={user.name}
                      className="w-full rounded-lg border border-[#2B2D35] bg-[#1B1C22] px-3.5 py-2.5 text-sm text-gray-400"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-[#2B2D35] pt-5">
              <button
                type="button"
                disabled={!canProceed}
                onClick={onContinue}
                className="rounded-lg bg-[#FA3C00] px-8 py-3 text-sm font-bold text-white transition hover:bg-[#D93400] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Continuer
              </button>
            </div>
          </div>

          {/* Encarts bleus à droite */}
          <div className="hidden space-y-5 lg:block">
            <div className="rounded-xl border border-[#293A66] bg-[#182342] p-4 text-xs text-blue-100">
              <div className="mb-1.5 flex items-center gap-2 font-bold text-white">
                <Users className="h-4 w-4 text-blue-300" />
                <span>Fortes opportunités de vente</span>
              </div>
              <p className="leading-relaxed text-blue-200">
                Des milliers d’acheteurs consultent MboaAuto.cm chaque jour à Douala, Yaoundé et
                partout au Cameroun.
              </p>
            </div>

            <div className="rounded-xl border border-[#293A66] bg-[#182342] p-4 text-xs text-blue-100">
              <div className="mb-1.5 flex items-center gap-2 font-bold text-white">
                <CheckCircle2 className="h-4 w-4 text-blue-300" />
                <span>On y est presque !</span>
              </div>
              <p className="leading-relaxed text-blue-200">
                Complétez ces informations pour obtenir votre estimation gratuite et choisir votre
                mode de vente.
              </p>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
