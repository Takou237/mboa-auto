import { Info, ShieldCheck } from 'lucide-react';
import type { MetaFilters } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';

interface Step4Props {
  subStep: 1 | 2 | 3;
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  meta: MetaFilters | null;
  onNext: () => void;
  onBack: () => void;
}

function Gauge({ level, color }: { level: number; color: string }) {
  return (
    <span className="inline-flex gap-0.5 align-middle">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`h-1.5 w-3 rounded-xs ${i <= level ? color : 'bg-[#2B2D35]'}`}
        />
      ))}
    </span>
  );
}

export function Step4ContactForms({
  subStep,
  draft,
  setDraft,
  meta,
  onNext,
  onBack,
}: Step4Props) {
  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  if (subStep === 1) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">4. Contact</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Nom <span className="text-[#FA3C00]">( 1 / 3 )</span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-gray-300">
            Ces informations sont nécessaires à la création d’une annonce. Vous décidez quelles
            informations vous concernant seront affichées dans l’annonce.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Salutation</label>
            <select
              value={draft.salutation}
              onChange={(e) => setDraft((p) => ({ ...p, salutation: e.target.value }))}
              className={inputClass}
            >
              <option value="">Veuillez sélectionner</option>
              <option value="M.">M.</option>
              <option value="Mme">Mme</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Prénom
            </label>
            <input
              type="text"
              value={draft.firstName}
              onChange={(e) => setDraft((p) => ({ ...p, firstName: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Nom de famille
            </label>
            <input
              type="text"
              value={draft.lastName}
              onChange={(e) => setDraft((p) => ({ ...p, lastName: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-[#2B2D35] bg-[#1B1C22] p-3.5 text-xs text-gray-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gray-300" />
            <span>
              Vos données personnelles seront transmises sous forme cryptée et traitées de manière
              confidentielle.
            </span>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Souhaitez-vous que votre nom apparaisse
              dans l’annonce ?
            </label>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-xs transition ${
                !draft.showNameInAd
                  ? 'border-purple-500 bg-purple-500/10 text-white'
                  : 'border-[#353844] bg-[#1B1C22] text-gray-300'
              }`}
            >
              <input
                type="radio"
                name="showNameInAd"
                checked={!draft.showNameInAd}
                onChange={() => setDraft((p) => ({ ...p, showNameInAd: false }))}
                className="mt-0.5 accent-purple-500"
              />
              <div>
                <p className="font-bold">Non</p>
                <p className="text-gray-400">Affiché : Vendeur privé</p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-xs transition ${
                draft.showNameInAd
                  ? 'border-purple-500 bg-purple-500/10 text-white'
                  : 'border-[#353844] bg-[#1B1C22] text-gray-300'
              }`}
            >
              <input
                type="radio"
                name="showNameInAd"
                checked={draft.showNameInAd}
                onChange={() => setDraft((p) => ({ ...p, showNameInAd: true }))}
                className="accent-purple-500"
              />
              <span className="font-bold">Oui</span>
            </label>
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
          <p className="text-xs font-semibold text-gray-400">4. Contact</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Adresse <span className="text-[#FA3C00]">( 2 / 3 )</span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-gray-300">
            Votre adresse est requise pour la publication de l’annonce. Toutefois, seuls votre ville
            et votre quartier seront affichés afin que l’acheteur puisse situer le véhicule.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-[#293A66] bg-[#182342] p-3.5 text-xs text-blue-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
          <span>
            Service actif dans toutes les régions du Cameroun (Douala, Yaoundé, Bafoussam, Garoua,
            Bamenda, Kribi, Limbé, etc.).
          </span>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_100px] gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                Rue / Quartier
              </label>
              <input
                type="text"
                value={draft.neighborhood}
                onChange={(e) => setDraft((p) => ({ ...p, neighborhood: e.target.value }))}
                placeholder="ex. Bonapriso / Bastos"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">N°</label>
              <input
                type="text"
                value={draft.streetNumber}
                onChange={(e) => setDraft((p) => ({ ...p, streetNumber: e.target.value }))}
                placeholder="ex. 12"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-[130px_1fr] gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">Code postal</label>
              <input
                type="text"
                value={draft.postalCode}
                onChange={(e) => setDraft((p) => ({ ...p, postalCode: e.target.value }))}
                placeholder="BP / 00237"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-200">
                <span className="text-[#FA3C00]">*</span> Ville / Emplacement
              </label>
              <select
                value={draft.city}
                onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))}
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
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">Pays</label>
            <input
              type="text"
              value={draft.country}
              onChange={(e) => setDraft((p) => ({ ...p, country: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-[#2B2D35] bg-[#1B1C22] p-3.5 text-xs text-gray-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gray-300" />
            <span>
              Afin de protéger votre vie privée, seuls{' '}
              <strong className="text-white">votre quartier et votre ville</strong> seront affichés
              dans l’annonce.
            </span>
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

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <p className="text-xs font-semibold text-gray-400">4. Contact</p>
        <h1 className="mt-1 text-2xl font-extrabold text-white">
          Numéro de téléphone <span className="text-[#FA3C00]">( 3 / 3 )</span>
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-gray-300">
          Ces informations sont nécessaires à la création d’une annonce. Vous décidez quelles
          informations vous concernant seront affichées dans l’annonce.
        </p>
      </div>

      <div className="grid grid-cols-[130px_1fr] gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">Code du pays</label>
          <select
            value={draft.phoneCountryCode}
            onChange={(e) => setDraft((p) => ({ ...p, phoneCountryCode: e.target.value }))}
            className={inputClass}
          >
            <option value="+237">+237 (CM)</option>
            <option value="+33">+33 (FR)</option>
            <option value="+49">+49 (DE)</option>
            <option value="+241">+241 (GA)</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-200">
            <span className="text-[#FA3C00]">*</span> Numéro de téléphone
          </label>
          <input
            type="tel"
            value={draft.phoneNumber}
            onChange={(e) => setDraft((p) => ({ ...p, phoneNumber: e.target.value }))}
            placeholder="699000000"
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-bold text-gray-200">
          <span className="text-[#FA3C00]">*</span> Souhaitez-vous être joignable par téléphone ?
        </label>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-xs transition ${
            draft.phoneReachability === 'none'
              ? 'border-purple-500 bg-purple-500/10 text-white'
              : 'border-[#353844] bg-[#1B1C22] text-gray-300'
          }`}
        >
          <input
            type="radio"
            name="phoneReachability"
            checked={draft.phoneReachability === 'none'}
            onChange={() => setDraft((p) => ({ ...p, phoneReachability: 'none' }))}
            className="mt-0.5 accent-purple-500"
          />
          <div className="space-y-1">
            <p className="font-bold">Non, n’affichez pas votre numéro de téléphone.</p>
            <p className="flex items-center gap-3 text-[11px] text-gray-400">
              <span>Accessibilité <Gauge level={1} color="bg-[#FA3C00]" /></span>
              <span>Confidentialité <Gauge level={3} color="bg-emerald-500" /></span>
            </p>
          </div>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-xs transition ${
            draft.phoneReachability === 'public'
              ? 'border-purple-500 bg-purple-500/10 text-white'
              : 'border-[#353844] bg-[#1B1C22] text-gray-300'
          }`}
        >
          <input
            type="radio"
            name="phoneReachability"
            checked={draft.phoneReachability === 'public'}
            onChange={() => setDraft((p) => ({ ...p, phoneReachability: 'public' }))}
            className="mt-0.5 accent-purple-500"
          />
          <div className="space-y-1">
            <p className="font-bold">
              Oui. Communiquez mon numéro de téléphone à toutes les personnes intéressées.
            </p>
            <p className="flex items-center gap-3 text-[11px] text-gray-400">
              <span>Accessibilité <Gauge level={3} color="bg-emerald-500" /></span>
              <span>Confidentialité <Gauge level={1} color="bg-[#FA3C00]" /></span>
            </p>
          </div>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-xs transition ${
            draft.phoneReachability === 'protected'
              ? 'border-purple-500 bg-purple-500/10 text-white'
              : 'border-[#353844] bg-[#1B1C22] text-gray-300'
          }`}
        >
          <input
            type="radio"
            name="phoneReachability"
            checked={draft.phoneReachability === 'protected'}
            onChange={() => setDraft((p) => ({ ...p, phoneReachability: 'protected' }))}
            className="mt-0.5 accent-purple-500"
          />
          <div className="w-full space-y-2">
            <span className="inline-block rounded bg-[#253B80] px-2 py-0.5 text-[10px] font-extrabold uppercase text-blue-100">
              Recommandation
            </span>
            <p className="font-bold">Oui, via un numéro de téléphone protégé.</p>
            <p className="flex items-center gap-3 text-[11px] text-gray-400">
              <span>Accessibilité <Gauge level={3} color="bg-emerald-500" /></span>
              <span>Confidentialité <Gauge level={3} color="bg-emerald-500" /></span>
            </p>
            <p className="text-[11px] leading-relaxed text-gray-300">
              Avec un numéro protégé, vous décidez quand vos acheteurs potentiels peuvent vous
              contacter et votre numéro personnel reste masqué.
            </p>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-gray-200">
                Accessibilité
              </label>
              <select
                value={draft.protectedAvailability}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, protectedAvailability: e.target.value }))
                }
                className={inputClass}
              >
                <option value="Tous les jours de 8h à 21h.">Tous les jours de 8h à 21h.</option>
                <option value="En semaine de 8h à 19h.">En semaine de 8h à 19h.</option>
                <option value="Week-end uniquement.">Week-end uniquement.</option>
              </select>
            </div>
          </div>
        </label>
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
