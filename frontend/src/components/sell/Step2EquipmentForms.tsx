import {
  AIRBAGS_OPTIONS,
  BREAKDOWN_ASSIST_OPTIONS,
  CLIMATISATION_OPTIONS,
  COMFORT_ADDITIONAL,
  COMFORT_SEATS_OTHER,
  CORNERING_LIGHTS_OPTIONS,
  CRUISE_CONTROL_OPTIONS,
  DAYTIME_LIGHTS_OPTIONS,
  EXTERIOR_COLORS,
  EXTRAS_OTHER,
  EXTRAS_SPECIAL,
  EXTRAS_TIRES,
  HEADLIGHT_OPTIONS,
  INFOTAINMENT_CONNECTIVITY,
  INFOTAINMENT_CONTROL,
  INFOTAINMENT_INSTRUMENTS,
  INFOTAINMENT_MULTIMEDIA,
  INTERIOR_COLORS,
  INTERIOR_MATERIALS,
  SECURITY_ASSIST_SYSTEMS,
  TOW_BAR_OPTIONS,
} from '../../data/vehicleEquipmentCatalog';
import type { SellDraftData } from '../../types/sellFlow';

interface Step2Props {
  subStep: 1 | 2 | 3 | 4 | 5;
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  onNext: () => void;
  onBack: () => void;
}

type ArrayKey =
  | 'assistSystems'
  | 'comfortSeatsOther'
  | 'comfortAdditional'
  | 'infotainmentMultimedia'
  | 'infotainmentControl'
  | 'infotainmentConnectivity'
  | 'infotainmentInstruments'
  | 'extrasTires'
  | 'extrasSpecial'
  | 'extrasOther';

export function Step2EquipmentForms({ subStep, draft, setDraft, onNext, onBack }: Step2Props) {
  const toggleInArray = (key: ArrayKey, value: string) => {
    setDraft((prev) => {
      const list = prev[key];
      const next = list.includes(value) ? list.filter((i) => i !== value) : [...list, value];
      return { ...prev, [key]: next };
    });
  };

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  const CheckRow = ({
    label,
    checked,
    onChange,
  }: {
    label: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }) => (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#353844] bg-[#1B1C22] px-3.5 py-3 text-xs text-gray-200 transition hover:border-purple-500/50">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-purple-500"
      />
      <span>{label}</span>
    </label>
  );

  const DualRow = ({
    label,
    frontChecked,
    rearChecked,
    onFrontChange,
    onRearChange,
  }: {
    label: string;
    frontChecked: boolean;
    rearChecked: boolean;
    onFrontChange: (v: boolean) => void;
    onRearChange: (v: boolean) => void;
  }) => (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-gray-300">{label}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <CheckRow label="Devant" checked={frontChecked} onChange={onFrontChange} />
        <CheckRow label="Arrière" checked={rearChecked} onChange={onRearChange} />
      </div>
    </div>
  );

  if (subStep === 1) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">2. Équipement</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Couleur et intérieur <span className="text-[#FA3C00]">( 1 / 5 )</span>
          </h1>
        </div>

        {/* Peinture extérieure */}
        <div className="space-y-4 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Peinture extérieure</p>
          <div className="grid grid-cols-4 gap-2.5">
            {EXTERIOR_COLORS.map((c) => {
              const selected = draft.exteriorColor === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, exteriorColor: c.name }))}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                    selected
                      ? 'border-purple-500 bg-purple-500/15 font-bold text-white'
                      : 'border-transparent text-gray-300 hover:bg-[#1B1C22]'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded border border-white/20"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="truncate">{c.name}</span>
                </button>
              );
            })}
          </div>
          <CheckRow
            label="Métallique"
            checked={draft.metallic}
            onChange={(val) => setDraft((p) => ({ ...p, metallic: val }))}
          />
        </div>

        {/* Intérieur */}
        <div className="space-y-4 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Intérieur</p>
          <div>
            <p className="mb-2 text-xs font-semibold text-gray-300">Matériel</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {INTERIOR_MATERIALS.map((mat) => (
                <label
                  key={mat}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 text-xs transition ${
                    draft.interiorMaterial === mat
                      ? 'border-purple-500 bg-purple-500/15 text-white'
                      : 'border-[#353844] bg-[#1B1C22] text-gray-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="interiorMaterial"
                    checked={draft.interiorMaterial === mat}
                    onChange={() => setDraft((p) => ({ ...p, interiorMaterial: mat }))}
                    className="accent-purple-500"
                  />
                  <span>{mat}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-gray-300">Couleur intérieure</p>
            <div className="grid grid-cols-4 gap-2.5">
              {INTERIOR_COLORS.map((c) => {
                const selected = draft.interiorColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, interiorColor: c.name }))}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-purple-500 bg-purple-500/15 font-bold text-white'
                        : 'border-transparent text-gray-300 hover:bg-[#1B1C22]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded border border-white/20"
                      style={{ background: c.hex }}
                    />
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
            Retour
          </button>
          <button type="button" onClick={onNext} className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]">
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
          <p className="text-xs font-semibold text-gray-400">2. Équipement</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Sécurité <span className="text-[#FA3C00]">( 2 / 5 )</span>
          </h1>
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Systèmes d’assistance</p>
          {SECURITY_ASSIST_SYSTEMS.map((item) => (
            <CheckRow
              key={item}
              label={item}
              checked={draft.assistSystems.includes(item)}
              onChange={() => toggleInArray('assistSystems', item)}
            />
          ))}
          <div>
            <label className="mb-1.5 mt-3 block text-xs font-bold text-gray-200">
              Régulateur de vitesse
            </label>
            <select
              value={draft.cruiseControl}
              onChange={(e) => setDraft((p) => ({ ...p, cruiseControl: e.target.value }))}
              className={inputClass}
            >
              <option value="">Veuillez sélectionner</option>
              {CRUISE_CONTROL_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <CheckRow
            label="Limiteur de vitesse"
            checked={draft.speedLimiter}
            onChange={(v) => setDraft((p) => ({ ...p, speedLimiter: v }))}
          />
          <CheckRow
            label="Système d’avertissement de distance"
            checked={draft.distanceWarning}
            onChange={(v) => setDraft((p) => ({ ...p, distanceWarning: v }))}
          />
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Protection des occupants</p>
          <select
            value={draft.airbags}
            onChange={(e) => setDraft((p) => ({ ...p, airbags: e.target.value }))}
            className={inputClass}
          >
            <option value="">Airbags — Veuillez sélectionner</option>
            {AIRBAGS_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <CheckRow
            label="Isofix (fixation pour siège enfant)"
            checked={draft.isofix}
            onChange={(v) => setDraft((p) => ({ ...p, isofix: v }))}
          />
          <CheckRow
            label="Siège passager Isofix"
            checked={draft.isofixPassenger}
            onChange={(v) => setDraft((p) => ({ ...p, isofixPassenger: v }))}
          />
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Lumière et vue</p>
          <select
            value={draft.headlights}
            onChange={(e) => setDraft((p) => ({ ...p, headlights: e.target.value }))}
            className={inputClass}
          >
            <option value="">Phares — Veuillez sélectionner</option>
            {HEADLIGHT_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <CheckRow
            label="Système de nettoyage des phares"
            checked={draft.headlightWasher}
            onChange={(v) => setDraft((p) => ({ ...p, headlightWasher: v }))}
          />
          <CheckRow
            label="Phares de route sans éblouissement"
            checked={draft.glareFreeHighBeam}
            onChange={(v) => setDraft((p) => ({ ...p, glareFreeHighBeam: v }))}
          />
          <CheckRow
            label="Assistance feux de route"
            checked={draft.highBeamAssist}
            onChange={(v) => setDraft((p) => ({ ...p, highBeamAssist: v }))}
          />
          <select
            value={draft.daytimeLights}
            onChange={(e) => setDraft((p) => ({ ...p, daytimeLights: e.target.value }))}
            className={inputClass}
          >
            <option value="">Feux de jour — Veuillez sélectionner</option>
            {DAYTIME_LIGHTS_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <select
            value={draft.corneringLights}
            onChange={(e) => setDraft((p) => ({ ...p, corneringLights: e.target.value }))}
            className={inputClass}
          >
            <option value="">Feux de virage — Veuillez sélectionner</option>
            {CORNERING_LIGHTS_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <CheckRow
            label="Phares antibrouillard"
            checked={draft.fogLights}
            onChange={(v) => setDraft((p) => ({ ...p, fogLights: v }))}
          />
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Protection contre le vol</p>
          <CheckRow
            label="Système d’alarme"
            checked={draft.alarmSystem}
            onChange={(v) => setDraft((p) => ({ ...p, alarmSystem: v }))}
          />
          <CheckRow
            label="Immobilisateur électronique"
            checked={draft.immobilizer}
            onChange={(v) => setDraft((p) => ({ ...p, immobilizer: v }))}
          />
        </div>

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
            Retour
          </button>
          <button type="button" onClick={onNext} className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]">
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  if (subStep === 3) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">2. Équipement</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Confort <span className="text-[#FA3C00]">( 3 / 5 )</span>
          </h1>
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Climatisation</p>
          <select
            value={draft.climatisation}
            onChange={(e) => setDraft((p) => ({ ...p, climatisation: e.target.value }))}
            className={inputClass}
          >
            <option value="">Veuillez sélectionner</option>
            {CLIMATISATION_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <CheckRow
            label="Chauffage auxiliaire"
            checked={draft.auxHeating}
            onChange={(v) => setDraft((p) => ({ ...p, auxHeating: v }))}
          />
          <CheckRow
            label="Pare-brise chauffant"
            checked={draft.heatedWindshield}
            onChange={(v) => setDraft((p) => ({ ...p, heatedWindshield: v }))}
          />
          <CheckRow
            label="Volant chauffant"
            checked={draft.heatedSteeringWheel}
            onChange={(v) => setDraft((p) => ({ ...p, heatedSteeringWheel: v }))}
          />
        </div>

        <div className="space-y-3 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Aide au stationnement</p>
          <CheckRow
            label="Systèmes de pilotage automatique"
            checked={draft.parkingAuto}
            onChange={(v) => setDraft((p) => ({ ...p, parkingAuto: v }))}
          />
          <DualRow
            label="Aide au stationnement acoustique"
            frontChecked={draft.parkingAcousticFront}
            rearChecked={draft.parkingAcousticRear}
            onFrontChange={(v) => setDraft((p) => ({ ...p, parkingAcousticFront: v }))}
            onRearChange={(v) => setDraft((p) => ({ ...p, parkingAcousticRear: v }))}
          />
          <div>
            <p className="mb-1.5 text-xs font-semibold text-gray-300">Aide visuelle au stationnement</p>
            <div className="grid grid-cols-2 gap-2.5">
              <CheckRow
                label="Caméra"
                checked={draft.parkingCamera}
                onChange={(v) => setDraft((p) => ({ ...p, parkingCamera: v }))}
              />
              <CheckRow
                label="Caméra 360°"
                checked={draft.parkingCamera360}
                onChange={(v) => setDraft((p) => ({ ...p, parkingCamera360: v }))}
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Sièges</p>
          <DualRow
            label="Sièges chauffants"
            frontChecked={draft.heatedSeatsFront}
            rearChecked={draft.heatedSeatsRear}
            onFrontChange={(v) => setDraft((p) => ({ ...p, heatedSeatsFront: v }))}
            onRearChange={(v) => setDraft((p) => ({ ...p, heatedSeatsRear: v }))}
          />
          <DualRow
            label="Réglage électrique du siège"
            frontChecked={draft.electricSeatsFront}
            rearChecked={draft.electricSeatsRear}
            onFrontChange={(v) => setDraft((p) => ({ ...p, electricSeatsFront: v }))}
            onRearChange={(v) => setDraft((p) => ({ ...p, electricSeatsRear: v }))}
          />
          <p className="pt-1 text-xs font-semibold text-gray-300">Autres fonctionnalités</p>
          {COMFORT_SEATS_OTHER.map((item) => (
            <CheckRow
              key={item}
              label={item}
              checked={draft.comfortSeatsOther.includes(item)}
              onChange={() => toggleInArray('comfortSeatsOther', item)}
            />
          ))}
        </div>

        <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Équipements de confort supplémentaires</p>
          {COMFORT_ADDITIONAL.map((item) => (
            <CheckRow
              key={item}
              label={item}
              checked={draft.comfortAdditional.includes(item)}
              onChange={() => toggleInArray('comfortAdditional', item)}
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
            Retour
          </button>
          <button type="button" onClick={onNext} className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]">
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  if (subStep === 4) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">2. Équipement</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Infodivertissement <span className="text-[#FA3C00]">( 4 / 5 )</span>
          </h1>
        </div>

        {[
          { title: 'Multimédia', key: 'infotainmentMultimedia' as const, items: INFOTAINMENT_MULTIMEDIA },
          { title: 'Fonctionnement et contrôle', key: 'infotainmentControl' as const, items: INFOTAINMENT_CONTROL },
          { title: 'Connectivité et interfaces', key: 'infotainmentConnectivity' as const, items: INFOTAINMENT_CONNECTIVITY },
          { title: 'Affichage des instruments', key: 'infotainmentInstruments' as const, items: INFOTAINMENT_INSTRUMENTS },
        ].map((group) => (
          <div key={group.key} className="space-y-2.5 border-t border-[#2B2D35] pt-5">
            <p className="text-xs font-extrabold text-white">{group.title}</p>
            {group.items.map((item) => (
              <CheckRow
                key={item}
                label={item}
                checked={draft[group.key].includes(item)}
                onChange={() => toggleInArray(group.key, item)}
              />
            ))}
          </div>
        ))}

        <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
          <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
            Retour
          </button>
          <button type="button" onClick={onNext} className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]">
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <p className="text-xs font-semibold text-gray-400">2. Équipement</p>
        <h1 className="mt-1 text-2xl font-extrabold text-white">
          Suppléments <span className="text-[#FA3C00]">( 5 / 5 )</span>
        </h1>
      </div>

      <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
        <p className="text-xs font-extrabold text-white">Pneus et jantes</p>
        {EXTRAS_TIRES.map((item) => (
          <CheckRow
            key={item}
            label={item}
            checked={draft.extrasTires.includes(item)}
            onChange={() => toggleInArray('extrasTires', item)}
          />
        ))}
        <div>
          <label className="mb-1.5 mt-2 block text-xs font-bold text-gray-200">
            Assistance dépannage
          </label>
          <select
            value={draft.breakdownAssist}
            onChange={(e) => setDraft((p) => ({ ...p, breakdownAssist: e.target.value }))}
            className={inputClass}
          >
            <option value="">Veuillez sélectionner</option>
            {BREAKDOWN_ASSIST_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <CheckRow
          label="Système de surveillance de la pression des pneus"
          checked={draft.tirePressureMonitor}
          onChange={(v) => setDraft((p) => ({ ...p, tirePressureMonitor: v }))}
        />
      </div>

      <div className="space-y-2.5 border-t border-[#2B2D35] pt-5">
        <p className="text-xs font-extrabold text-white">Équipement spécial</p>
        {EXTRAS_SPECIAL.map((item) => (
          <CheckRow
            key={item}
            label={item}
            checked={draft.extrasSpecial.includes(item)}
            onChange={() => toggleInArray('extrasSpecial', item)}
          />
        ))}
        <div>
          <label className="mb-1.5 mt-2 block text-xs font-bold text-gray-200">
            Barre de remorquage
          </label>
          <select
            value={draft.towBar}
            onChange={(e) => setDraft((p) => ({ ...p, towBar: e.target.value }))}
            className={inputClass}
          >
            <option value="">Veuillez sélectionner</option>
            {TOW_BAR_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        {EXTRAS_OTHER.map((item) => (
          <CheckRow
            key={item}
            label={item}
            checked={draft.extrasOther.includes(item)}
            onChange={() => toggleInArray('extrasOther', item)}
          />
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
        <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
          Retour
        </button>
        <button type="button" onClick={onNext} className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]">
          Prêt
        </button>
      </div>
    </div>
  );
}
