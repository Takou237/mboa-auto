import { Car, Check, CheckCircle2, Users } from 'lucide-react';
import { useMemo } from 'react';
import { DOORS_OPTIONS, MONTHS_FR } from '../../data/vehicleEquipmentCatalog';
import { formatFcfa } from '../../lib/format';
import type { MetaFilters, User } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';
import { estimateVehiclePriceFcfa } from '../../types/sellFlow';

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
  const brands = meta?.brands ?? [];
  const popularBrands = useMemo(
    () => brands.filter((b) => b.is_popular).slice(0, 6),
    [brands]
  );

  const selectedBrand = brands.find((b) => String(b.id) === draft.brandId);
  const models = selectedBrand?.car_models ?? [];

  const canProceed = Boolean(draft.brandId && draft.carModelId && draft.year && draft.mileageKm);
  const estimatedPrice = canProceed ? estimateVehiclePriceFcfa(draft) : null;

  const progressPct = useMemo(() => {
    let score = 15;
    if (draft.brandId) score += 20;
    if (draft.carModelId) score += 20;
    if (draft.year && draft.month) score += 15;
    if (draft.mileageKm) score += 15;
    if (draft.powerValue) score += 15;
    return Math.min(92, score);
  }, [draft.brandId, draft.carModelId, draft.year, draft.month, draft.mileageKm, draft.powerValue]);

  const years = useMemo(() => {
    const arr: string[] = [];
    for (let y = 2026; y >= 1990; y--) arr.push(String(y));
    return arr;
  }, []);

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
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Autres marques</label>
              <div className="flex items-center gap-2.5">
                <select
                  value={draft.brandId}
                  onChange={(e) => {
                    const b = brands.find((item) => String(item.id) === e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      brandId: e.target.value,
                      brandName: b?.name || '',
                      carModelId: '',
                      modelName: '',
                    }));
                  }}
                  className={inputClass}
                >
                  <option value="">Sélectionner une marque</option>
                  {brands.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {draft.brandId && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
              </div>
            </div>

            {/* Modèle */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Modèle</label>
              <div className="flex items-center gap-2.5">
                <select
                  value={draft.carModelId}
                  disabled={!draft.brandId}
                  onChange={(e) => {
                    const m = models.find((item) => String(item.id) === e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      carModelId: e.target.value,
                      modelName: m?.name || '',
                      vehicleType: m?.vehicle_type || prev.vehicleType,
                      titleSuffix: m?.name || prev.titleSuffix,
                    }));
                  }}
                  className={inputClass}
                >
                  <option value="">Sélectionner un modèle</option>
                  {models.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.name}
                    </option>
                  ))}
                </select>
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

            {/* Kilométrage */}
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

            {/* Détails du modèle */}
            <div className="border-t border-[#2B2D35] pt-5">
              <h2 className="mb-4 text-sm font-extrabold text-white">Détails du modèle</h2>

              <div className="space-y-4">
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
      </div>
    </div>
  );
}
