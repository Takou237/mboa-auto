import { CheckCircle2, ImagePlus, Loader2, LocateFixed, MapPin, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { DARK_INPUT_CLS, GARAGE_VEHICLE_TYPES, WORK_CATEGORIES } from '../lib/userSpace';
import type { Garage } from '../types';

interface AddGarageModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (garage: Garage) => void;
  garageToEdit?: Garage | null;
}

export function AddGarageModal({ open, onClose, onSaved, garageToEdit }: AddGarageModalProps) {
  const { user, meta } = useApp();
  const [name, setName] = useState('');
  const [city, setCity] = useState('Douala');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [openingHours, setOpeningHours] = useState('Lun - Sam : 08h00 - 18h00');
  const [description, setDescription] = useState('');
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(['auto']);
  const [specialties, setSpecialties] = useState<string[]>(['mecanique']);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setPhotoFile(null);
    if (garageToEdit) {
      setName(garageToEdit.name || garageToEdit.company_name || '');
      setCity(garageToEdit.city || 'Douala');
      setAddress(garageToEdit.address || garageToEdit.garage_address || '');
      setPhone(garageToEdit.phone || '');
      setWhatsapp(garageToEdit.whatsapp_number || '');
      setOpeningHours(garageToEdit.opening_hours || 'Lun - Sam : 08h00 - 18h00');
      setDescription(garageToEdit.description || garageToEdit.garage_description || '');
      setVehicleTypes(garageToEdit.vehicle_types?.length ? garageToEdit.vehicle_types : ['auto']);
      setSpecialties(garageToEdit.specialties || garageToEdit.garage_specialties || ['mecanique']);
      setLatitude(garageToEdit.latitude ?? null);
      setLongitude(garageToEdit.longitude ?? null);
      setGeoError('');
      setPhotoPreview(garageToEdit.photo_path || garageToEdit.garage_photo_path || '');
    } else {
      setName('');
      setCity(user?.city || 'Douala');
      setAddress('');
      setPhone(user?.phone || '');
      setWhatsapp(user?.whatsapp_number || '');
      setOpeningHours('Lun - Sam : 08h00 - 18h00');
      setDescription('');
      setVehicleTypes(['auto']);
      setSpecialties(['mecanique']);
      setLatitude(null);
      setLongitude(null);
      setGeoError('');
      setPhotoPreview('');
    }
  }, [open, garageToEdit, user]);

  if (!open) return null;

  const toggleVehicleType = (val: string) => {
    if (val === 'auto') {
      setVehicleTypes(['auto']);
      return;
    }
    setVehicleTypes((prev) => {
      const withoutAuto = prev.filter((item) => item !== 'auto');
      const next = withoutAuto.includes(val)
        ? withoutAuto.filter((item) => item !== val)
        : [...withoutAuto, val];
      return next.length > 0 ? next : ['auto'];
    });
  };

  const toggleSpecialty = (val: string) => {
    setSpecialties((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const captureGarageGps = () => {
    if (!navigator.geolocation) {
      setGeoError('La géolocalisation n’est pas supportée par votre navigateur.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(7)));
        setLongitude(Number(pos.coords.longitude.toFixed(7)));
        setGeoLoading(false);
      },
      () => {
        setGeoError('Impossible de récupérer votre position GPS. Vérifiez les autorisations de localisation.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('city', city);
      fd.append('address', address.trim());
      fd.append('phone', phone.trim());
      fd.append('whatsapp_number', whatsapp.trim());
      fd.append('opening_hours', openingHours.trim());
      fd.append('description', description.trim());
      fd.append('vehicle_types', JSON.stringify(vehicleTypes));
      fd.append('specialties', JSON.stringify(specialties));
      if (latitude !== null && longitude !== null) {
        fd.append('latitude', String(latitude));
        fd.append('longitude', String(longitude));
      }
      if (photoFile) {
        fd.append('photo', photoFile);
      }

      const endpoint = garageToEdit ? `/garages/${garageToEdit.id}` : '/garages';
      const res = await apiRequest<{ garage: Garage }>(endpoint, {
        method: 'POST',
        body: fd,
      });

      onSaved(res.garage);
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Erreur lors de l’enregistrement du garage.');
    } finally {
      setSaving(false);
    }
  };

  const cities = meta?.cities.map((c) => c.name) || ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#2B2D35] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FA3C00]/15 text-[#FA3C00]">
              <Wrench className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {garageToEdit ? 'Modifier mon garage' : 'Ajouter un garage'}
              </h2>
              <p className="text-xs text-gray-400">
                Renseignez les informations de votre atelier pour apparaître dans l’annuaire et recevoir des devis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-[#23252C] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Nom du garage *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Garage Auto Pro Akwa"
                className={DARK_INPUT_CLS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Ville *</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className={DARK_INPUT_CLS}>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Adresse / Quartier</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex: Akwa, Rue Castelnau, face pharmacie..."
                className={DARK_INPUT_CLS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Téléphone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+237 6XX XX XX XX"
                className={DARK_INPUT_CLS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-300">WhatsApp</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="2376XXXXXXXX"
                className={DARK_INPUT_CLS}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-gray-300">Horaires d’ouverture</label>
              <input
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder="Lun - Sam : 08h00 - 18h00"
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>

          {/* Capture Position GPS à l'intérieur du garage */}
          <div className="rounded-xl border border-[#FA3C00]/35 bg-[#FA3C00]/5 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <MapPin className="h-4 w-4 text-[#FA3C00]" />
                  Position GPS exacte du garage (Itinéraires)
                </p>
                <p className="text-[11px] leading-relaxed text-gray-300">
                  Placez-vous à l’intérieur de votre garage et capturez votre position GPS actuelle afin que vos clients puissent tracer l’itinéraire exact jusqu’à votre atelier.
                </p>
              </div>
              <button
                type="button"
                onClick={captureGarageGps}
                disabled={geoLoading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
              >
                {geoLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                {geoLoading ? 'Capture en cours...' : 'Capturer ma position GPS'}
              </button>
            </div>
            {latitude !== null && longitude !== null && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Position capturée : {latitude}, {longitude}
              </p>
            )}
            {geoError && (
              <p className="mt-2 text-[11px] font-semibold text-red-400">{geoError}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-300">
              Type de garage (véhicules pris en charge) *
            </label>
            <p className="mb-2 text-[11px] text-gray-400">
              Sélectionnez <span className="font-semibold text-white">Auto</span> pour tous les véhicules, ou précisez les catégories (moto, voiture, camion...).
            </p>
            <div className="flex flex-wrap gap-2">
              {GARAGE_VEHICLE_TYPES.map((vt) => {
                const selected = vehicleTypes.includes(vt.value);
                return (
                  <button
                    key={vt.value}
                    type="button"
                    onClick={() => toggleVehicleType(vt.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#FA3C00] bg-[#FA3C00]/20 text-white'
                        : 'border-[#2B2D35] bg-[#1C1D22] text-gray-400 hover:text-white'
                    }`}
                  >
                    {vt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-gray-300">Spécialités de l’atelier</label>
            <div className="flex flex-wrap gap-2">
              {WORK_CATEGORIES.map((w) => {
                const selected = specialties.includes(w.value);
                return (
                  <button
                    key={w.value}
                    type="button"
                    onClick={() => toggleSpecialty(w.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#FA3C00] bg-[#FA3C00]/20 text-white'
                        : 'border-[#2B2D35] bg-[#1C1D22] text-gray-400 hover:text-white'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-300">Description & Services</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Diagnostic multimarque, réparation moteur, climatisation, carrosserie..."
              className={DARK_INPUT_CLS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-300">Photo du garage</label>
            <div className="flex flex-wrap items-center gap-4">
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Aperçu garage"
                  className="h-16 w-24 rounded-lg border border-[#2B2D35] object-cover"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-gray-200 hover:border-[#FA3C00]">
                <ImagePlus className="h-4 w-4 text-[#FA3C00]" />
                <span>{photoFile ? photoFile.name : 'Choisir une image'}</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#2B2D35] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#D93400] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {garageToEdit ? 'Enregistrer les modifications' : 'Créer mon garage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
