import {
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc,
  Info,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { MetaFilters, VehicleImage } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';
import { Step1VehicleDataForms } from './Step1VehicleDataForms';
import { Step2EquipmentForms } from './Step2EquipmentForms';
import { Step3DetailsForms } from './Step3DetailsForms';
import { Step4ContactForms } from './Step4ContactForms';

interface ListingHubWizardProps {
  showSellerTypeScreen: boolean;
  onConfirmSellerType: () => void;
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  meta: MetaFilters | null;
  newFiles: File[];
  setNewFiles: React.Dispatch<React.SetStateAction<File[]>>;
  existingImages: VehicleImage[];
  onRemoveExistingImage: (id: number) => void;
  saving: boolean;
  error: string;
  onSaveDraft: () => Promise<void>;
  onPublishOrUpdate: () => Promise<void>;
  isEditMode: boolean;
}

type ActiveSubView =
  | null
  | { step: 1; sub: 1 | 2 | 3 }
  | { step: 2; sub: 1 | 2 | 3 | 4 | 5 }
  | { step: 3; sub: 1 | 2 | 3 }
  | { step: 4; sub: 1 | 2 | 3 };

export function ListingHubWizard({
  showSellerTypeScreen,
  onConfirmSellerType,
  draft,
  setDraft,
  meta,
  newFiles,
  setNewFiles,
  existingImages,
  onRemoveExistingImage,
  saving,
  error,
  onSaveDraft,
  onPublishOrUpdate,
  isEditMode,
}: ListingHubWizardProps) {
  const [activeView, setActiveView] = useState<ActiveSubView>(null);
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({
    1: isEditMode,
    2: false,
    3: false,
    4: false,
  });

  if (showSellerTypeScreen) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">Créer une annonce</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Type d’annonce & vendeur
          </h1>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-gray-200">Que souhaitez-vous faire avec ce véhicule ?</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'sale' as const, title: 'À vendre', desc: 'Vendre définitivement le véhicule' },
              { id: 'rent' as const, title: 'À louer', desc: 'Proposer en location (jour / sem. / mois)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDraft((p) => ({ ...p, listingType: opt.id }))}
                className={`rounded-xl border p-4 text-left transition ${
                  draft.listingType === opt.id
                    ? 'border-[#FA3C00] bg-[#FA3C00]/10'
                    : 'border-[#2B2D35] bg-[#16171C] hover:border-[#3A3D47]'
                }`}
              >
                <p className="text-sm font-extrabold text-white">{opt.title}</p>
                <p className="mt-1 text-xs text-gray-400">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-gray-200">Sélectionnez le type de vendeur</p>
          <label
            className={`block cursor-pointer rounded-xl border p-5 transition ${
              draft.sellerType === 'particulier'
                ? 'border-purple-500 bg-purple-500/10'
                : 'border-[#2B2D35] bg-[#16171C] hover:border-[#3A3D47]'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="sellerType"
                checked={draft.sellerType === 'particulier'}
                onChange={() => setDraft((p) => ({ ...p, sellerType: 'particulier' }))}
                className="mt-1 accent-purple-500"
              />
              <div className="space-y-2 text-xs">
                <p className="text-sm font-extrabold text-white">
                  Particulier (à partir de 0 FCFA par annonce)
                </p>
                <p className="text-gray-300">
                  Vous vendez un véhicule d’occasion dont vous êtes propriétaire.
                </p>
                <p className="flex items-center gap-1.5 text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  <span>2 annonces gratuites par mois</span>
                </p>
              </div>
            </div>
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-[#293A66] bg-[#182342] p-3.5 text-xs text-blue-100">
            <Info className="h-4 w-4 shrink-0 text-blue-300" />
            <span>Annonce gratuite disponible pour les véhicules particuliers au Cameroun.</span>
          </div>

          <label
            className={`block cursor-pointer rounded-xl border p-5 transition ${
              draft.sellerType === 'commercial'
                ? 'border-purple-500 bg-purple-500/10'
                : 'border-[#2B2D35] bg-[#16171C] hover:border-[#3A3D47]'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="sellerType"
                checked={draft.sellerType === 'commercial'}
                onChange={() => setDraft((p) => ({ ...p, sellerType: 'commercial' }))}
                className="mt-1 accent-purple-500"
              />
              <div className="space-y-2 text-xs">
                <p className="text-sm font-extrabold text-white">
                  Publicité commerciale / Professionnel (à partir de 0 FCFA par annonce)
                </p>
                <p className="text-gray-300">
                  Vous vendez un véhicule d’occasion provenant d’une activité commerciale ou d’un
                  parc concessionnaire.
                </p>
                <p className="flex items-center gap-1.5 text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  <span>10 annonces par mois</span>
                </p>
              </div>
            </div>
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onConfirmSellerType}
            className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400]"
          >
            Plus loin
          </button>
        </div>
      </div>
    );
  }

  // Sub-step views
  if (activeView?.step === 1) {
    return (
      <Step1VehicleDataForms
        subStep={activeView.sub}
        draft={draft}
        setDraft={setDraft}
        meta={meta}
        onBack={() => {
          if (activeView.sub === 1) setActiveView(null);
          else setActiveView({ step: 1, sub: (activeView.sub - 1) as 1 | 2 });
        }}
        onNext={() => {
          if (activeView.sub < 3) {
            setActiveView({ step: 1, sub: (activeView.sub + 1) as 2 | 3 });
          } else {
            setDraft((p) => ({
              ...p,
              completedSteps: { ...p.completedSteps, step1: true },
            }));
            setExpandedSteps((prev) => ({ ...prev, 1: true }));
            setActiveView(null);
          }
        }}
      />
    );
  }

  if (activeView?.step === 2) {
    return (
      <Step2EquipmentForms
        subStep={activeView.sub}
        draft={draft}
        setDraft={setDraft}
        onBack={() => {
          if (activeView.sub === 1) setActiveView(null);
          else setActiveView({ step: 2, sub: (activeView.sub - 1) as 1 | 2 | 3 | 4 });
        }}
        onNext={() => {
          if (activeView.sub < 5) {
            setActiveView({ step: 2, sub: (activeView.sub + 1) as 2 | 3 | 4 | 5 });
          } else {
            setDraft((p) => ({
              ...p,
              completedSteps: { ...p.completedSteps, step2: true },
            }));
            setExpandedSteps((prev) => ({ ...prev, 2: true }));
            setActiveView(null);
          }
        }}
      />
    );
  }

  if (activeView?.step === 3) {
    return (
      <Step3DetailsForms
        subStep={activeView.sub}
        draft={draft}
        setDraft={setDraft}
        newFiles={newFiles}
        setNewFiles={setNewFiles}
        existingImages={existingImages}
        onRemoveExistingImage={onRemoveExistingImage}
        onBack={() => {
          if (activeView.sub === 1) setActiveView(null);
          else setActiveView({ step: 3, sub: (activeView.sub - 1) as 1 | 2 });
        }}
        onNext={() => {
          if (activeView.sub < 3) {
            setActiveView({ step: 3, sub: (activeView.sub + 1) as 2 | 3 });
          } else {
            setDraft((p) => ({
              ...p,
              completedSteps: { ...p.completedSteps, step3: true },
            }));
            setExpandedSteps((prev) => ({ ...prev, 3: true }));
            setActiveView(null);
          }
        }}
      />
    );
  }

  if (activeView?.step === 4) {
    return (
      <Step4ContactForms
        subStep={activeView.sub}
        draft={draft}
        setDraft={setDraft}
        meta={meta}
        onBack={() => {
          if (activeView.sub === 1) setActiveView(null);
          else setActiveView({ step: 4, sub: (activeView.sub - 1) as 1 | 2 });
        }}
        onNext={() => {
          if (activeView.sub < 3) {
            setActiveView({ step: 4, sub: (activeView.sub + 1) as 2 | 3 });
          } else {
            setDraft((p) => ({
              ...p,
              completedSteps: { ...p.completedSteps, step4: true },
            }));
            setExpandedSteps((prev) => ({ ...prev, 4: true }));
            setActiveView(null);
          }
        }}
      />
    );
  }

  // Main 4-step Hub view
  const { step1, step2, step3, step4 } = draft.completedSteps;
  const allCompleted = step1 && step2 && step3 && step4;
  const nextStep = !step1 ? 1 : !step2 ? 2 : !step3 ? 3 : !step4 ? 4 : 0;

  const monthFormatted = String(draft.month || '1').padStart(2, '0');

  const stepsConfig = [
    {
      num: 1 as const,
      title: '1. Données du véhicule',
      desc: 'Données de base, conduite et environnement, état et inspection',
      icon: Car,
      done: step1,
      subSteps: [
        { sub: 1 as const, label: 'Données de base' },
        { sub: 2 as const, label: 'Groupe motopropulseur et environnement' },
        { sub: 3 as const, label: 'État et inspection' },
      ],
    },
    {
      num: 2 as const,
      title: '2. Équipement',
      desc: 'Couleur et intérieur, Sécurité, Confort, Infodivertissement, Options',
      icon: Disc,
      done: step2,
      subSteps: [
        { sub: 1 as const, label: 'Couleur et intérieur' },
        { sub: 2 as const, label: 'Sécurité' },
        { sub: 3 as const, label: 'Confort' },
        { sub: 4 as const, label: 'Systèmes d’infodivertissement' },
        { sub: 5 as const, label: 'Extras' },
      ],
    },
    {
      num: 3 as const,
      title: '3. Détails',
      desc: 'Images et vidéo, Titre et description, Prix',
      icon: Sparkles,
      done: step3,
      subSteps: [
        { sub: 1 as const, label: 'Images et vidéos' },
        { sub: 2 as const, label: 'Titre et description' },
        { sub: 3 as const, label: 'Prix' },
      ],
    },
    {
      num: 4 as const,
      title: '4. Contact',
      desc: 'Nom, adresse, numéro de téléphone',
      icon: UserCheck,
      done: step4,
      subSteps: [
        { sub: 1 as const, label: 'Nom' },
        { sub: 2 as const, label: 'Adresse' },
        { sub: 3 as const, label: 'Numéro de téléphone' },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
          {isEditMode ? 'Modifier votre annonce :' : 'Plus que 4 étapes avant votre annonce :'}
        </h1>
        <p className="mt-2 text-sm font-bold text-gray-200">
          {draft.brandName} {draft.modelName} , première immatriculation {monthFormatted}/
          {draft.year}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs font-semibold text-red-400">
          {error}
        </div>
      )}

      <div className="divide-y divide-[#2B2D35] border-y border-[#2B2D35]">
        {stepsConfig.map((step) => {
          const Icon = step.icon;
          const isNext = nextStep === step.num;
          const expanded = expandedSteps[step.num];

          return (
            <div key={step.num} className="py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/40 bg-purple-500/10 text-purple-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      {step.done && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                      <h2 className="text-base font-extrabold text-white">{step.title}</h2>
                    </div>
                    {!step.done && (
                      <p className="mt-1 text-xs text-gray-400">{step.desc}</p>
                    )}
                  </div>
                </div>

                {step.done ? (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSteps((prev) => ({ ...prev, [step.num]: !prev[step.num] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-300 underline hover:text-white"
                  >
                    <span>{expanded ? 'Fermer' : 'Modifier'}</span>
                    {expanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveView({ step: step.num, sub: 1 })}
                    className={`shrink-0 rounded-lg px-5 py-2 text-xs font-bold transition ${
                      isNext
                        ? 'bg-[#FA3C00] text-white hover:bg-[#D93400]'
                        : 'border border-purple-500 text-purple-300 hover:bg-purple-500/15'
                    }`}
                  >
                    Ajouter
                  </button>
                )}
              </div>

              {step.done && expanded && (
                <div className="mt-4 ml-5 space-y-3 border-l-2 border-[#253B80] pl-6">
                  {step.subSteps.map((sub) => (
                    <div
                      key={sub.sub}
                      className="flex items-center justify-between border-b border-[#2B2D35]/60 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2.5 text-xs font-bold text-white">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span>{sub.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveView({ step: step.num, sub: sub.sub } as ActiveSubView)
                        }
                        className="text-xs font-semibold text-[#FA3C00] underline hover:text-white"
                      >
                        Modifier
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={saving || !draft.brandId || !draft.carModelId}
          onClick={onSaveDraft}
          className="rounded-lg border border-[#353844] px-4 py-2.5 text-xs font-bold text-gray-300 transition hover:border-purple-500 hover:text-white disabled:opacity-40"
        >
          {saving ? 'Enregistrement...' : 'Sauvegarder en brouillon'}
        </button>

        <button
          type="button"
          disabled={saving || (!allCompleted && !isEditMode)}
          onClick={onPublishOrUpdate}
          className="rounded-lg bg-[#FA3C00] px-8 py-3 text-xs font-bold text-white transition hover:bg-[#D93400] disabled:cursor-not-allowed disabled:bg-[#2A2C34] disabled:text-gray-500"
        >
          {saving
            ? 'Enregistrement...'
            : isEditMode
              ? 'Sauvegarder'
              : 'Sauvegarder & Publier'}
        </button>
      </div>
    </div>
  );
}
