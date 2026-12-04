import { ImagePlus, Trash2, Video } from 'lucide-react';
import type { VehicleImage } from '../../types';
import type { SellDraftData } from '../../types/sellFlow';

interface Step3Props {
  subStep: 1 | 2 | 3;
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  newFiles: File[];
  setNewFiles: React.Dispatch<React.SetStateAction<File[]>>;
  existingImages: VehicleImage[];
  onRemoveExistingImage: (id: number) => void;
  onNext: () => void;
  onBack: () => void;
}

export function Step3DetailsForms({
  subStep,
  draft,
  setDraft,
  newFiles,
  setNewFiles,
  existingImages,
  onRemoveExistingImage,
  onNext,
  onBack,
}: Step3Props) {
  const totalImages = existingImages.length + newFiles.length;

  const handleFileChange = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const remaining = Math.max(0, 15 - existingImages.length - newFiles.length);
    setNewFiles((prev) => [...prev, ...incoming.slice(0, remaining)]);
  };

  const inputClass =
    'w-full rounded-lg border border-[#353844] bg-[#16171C] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500';

  if (subStep === 1) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4">
        <div>
          <p className="text-xs font-semibold text-gray-400">3. Détails</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Images et vidéo <span className="text-[#FA3C00]">( 1 / 3 )</span>
          </h1>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-white">
              {totalImages} image{totalImages > 1 ? 's' : ''} sur 15{' '}
              <span className="font-normal text-gray-400">(JPG/PNG, max. 10 Mo par image)</span>
            </span>
            <span className="text-[#FA3C00] underline">Conseils pour les images</span>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#383B47] bg-[#1B1C22]/60 px-6 py-12 text-center transition hover:border-purple-500">
            <ImagePlus className="mb-3 h-10 w-10 text-gray-300" />
            <span className="rounded-lg border border-purple-500 px-5 py-2 text-xs font-bold text-purple-300">
              Sélectionner des images
            </span>
            <span className="mt-2 text-xs text-gray-400">
              ...ou ajoutez par glisser-déposer
            </span>
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files)}
            />
          </label>

          {totalImages > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {existingImages.map((img) => (
                <div key={img.id} className="group relative overflow-hidden rounded-lg border border-[#2B2D35]">
                  <img src={img.path} alt="Véhicule" className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemoveExistingImage(img.id)}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {newFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="group relative overflow-hidden rounded-lg border border-purple-500/40">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-[#2B2D35] pt-5">
          <p className="text-xs font-extrabold text-white">Vidéo YouTube</p>
          <p className="text-xs leading-relaxed text-gray-300">
            Vous pouvez encore mieux promouvoir votre véhicule grâce à une vidéo ! Enregistrez une
            vidéo de votre véhicule, publiez-la sur YouTube et collez le lien ci-dessous.
          </p>
          <div className="flex overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
            <div className="flex items-center justify-center border-r border-[#353844] bg-[#1B1C22] px-3 text-red-500">
              <Video className="h-5 w-5" />
            </div>
            <input
              type="url"
              value={draft.youtubeUrl}
              onChange={(e) => setDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white outline-none"
            />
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
          <p className="text-xs font-semibold text-gray-400">3. Détails</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Titre et description <span className="text-[#FA3C00]">( 2 / 3 )</span>
          </h1>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              <span className="text-[#FA3C00]">*</span> Titre de l’annonce
            </label>
            <div className="flex overflow-hidden rounded-lg border border-[#353844] bg-[#16171C]">
              <span className="flex items-center border-r border-[#353844] bg-[#1B1C22] px-3.5 text-sm font-bold text-gray-300">
                {draft.brandName || 'Marque'}
              </span>
              <input
                type="text"
                required
                value={draft.titleSuffix}
                onChange={(e) => setDraft((p) => ({ ...p, titleSuffix: e.target.value }))}
                placeholder={draft.modelName || 'ex. X5 xDrive30d M Sport'}
                className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-gray-400">
              Le nom de la marque fait partie intégrante du titre de l’annonce et ne peut être
              modifié.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-200">
              Description du véhicule
            </label>
            <textarea
              rows={6}
              value={draft.description}
              onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              placeholder="Nous vous recommandons de détailler les avantages et les caractéristiques spécifiques de votre véhicule dans la description."
              className={inputClass}
            />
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

  const isRent = draft.listingType === 'rent';
  const minAmount = isRent ? 1000 : 100000;

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <p className="text-xs font-semibold text-gray-400">3. Détails</p>
        <h1 className="mt-1 text-2xl font-extrabold text-white">
          {isRent ? 'Tarif de location' : 'Prix'} <span className="text-[#FA3C00]">( 3 / 3 )</span>
        </h1>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold text-gray-200">Type d’annonce</p>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { id: 'sale' as const, label: 'À vendre' },
            { id: 'rent' as const, label: 'À louer' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDraft((p) => ({ ...p, listingType: opt.id }))}
              className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                draft.listingType === opt.id
                  ? 'border-[#FA3C00] bg-[#FA3C00]/15 text-white'
                  : 'border-[#353844] bg-[#16171C] text-gray-300 hover:border-gray-500'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold text-gray-200">
          <span className="text-[#FA3C00]">*</span> {isRent ? 'Tarif de location' : 'Prix'}
        </label>
        <div className={`grid gap-3 ${isRent ? 'sm:grid-cols-[1fr_150px_150px]' : 'sm:grid-cols-[1fr_180px]'}`}>
          <div className="relative">
            <input
              type="number"
              min={minAmount}
              step={isRent ? 1000 : 50000}
              required
              value={draft.priceFcfa}
              onChange={(e) => setDraft((p) => ({ ...p, priceFcfa: e.target.value }))}
              placeholder={isRent ? 'ex. 25000' : 'ex. 8500000'}
              className={`${inputClass} pr-16`}
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
              FCFA
            </span>
          </div>
          {isRent && (
            <select
              value={draft.rentPeriod}
              onChange={(e) =>
                setDraft((p) => ({ ...p, rentPeriod: e.target.value as 'day' | 'week' | 'month' }))
              }
              className={inputClass}
            >
              <option value="day">Par jour</option>
              <option value="week">Par semaine</option>
              <option value="month">Par mois</option>
            </select>
          )}
          <select
            value={draft.priceType}
            onChange={(e) =>
              setDraft((p) => ({ ...p, priceType: e.target.value as 'fixe' | 'negociable' }))
            }
            className={inputClass}
          >
            <option value="fixe">{isRent ? 'Tarif fixe' : 'Prix fixe'}</option>
            <option value="negociable">Négociable</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#2B2D35] pt-5">
        <button type="button" onClick={onBack} className="text-xs font-semibold text-gray-300 underline hover:text-white">
          Retour
        </button>
        <button
          type="button"
          disabled={!draft.priceFcfa || Number(draft.priceFcfa) < minAmount}
          onClick={onNext}
          className="rounded-lg bg-[#FA3C00] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#D93400] disabled:opacity-45"
        >
          Prêt
        </button>
      </div>
    </div>
  );
}
