import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DirectSaleFlow } from '../components/sell/DirectSaleFlow';
import { ListingHubWizard } from '../components/sell/ListingHubWizard';
import { SellPreFlow } from '../components/sell/SellPreFlow';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Vehicle, VehicleImage } from '../types';
import { createInitialSellDraft, type SellDraftData } from '../types/sellFlow';

type SellStage = 'start' | 'express' | 'seller_type' | 'hub';

export function SellVehiclePage() {
  const { meta, user, token } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const modeParam = searchParams.get('mode');
  const editIdParam = searchParams.get('id');
  const parkVehicleId = searchParams.get('park_vehicle_id');
  const isDirectSaleIntent = searchParams.get('intent') === 'c2b';

  const [stage, setStage] = useState<SellStage>(
    modeParam === 'edit' && editIdParam ? 'hub' : 'start'
  );
  const [draft, setDraft] = useState<SellDraftData>(() =>
    createInitialSellDraft(user?.name || '', user?.city || 'Douala', user?.phone || '')
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<VehicleImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(modeParam === 'edit' && editIdParam));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill from Mon Parc query params
  useEffect(() => {
    const brandName = searchParams.get('brand_name')?.toLowerCase();
    const modelName = searchParams.get('model_name')?.toLowerCase();
    if (!brandName || !meta?.brands) return;
    const matchedBrand = meta.brands.find((b) => b.name.toLowerCase() === brandName);
    if (!matchedBrand) return;
    const matchedModel = modelName
      ? matchedBrand.car_models?.find((m) => m.name.toLowerCase() === modelName)
      : undefined;

    setDraft((prev) => ({
      ...prev,
      parkVehicleId: parkVehicleId || prev.parkVehicleId,
      brandId: prev.brandId || String(matchedBrand.id),
      brandName: prev.brandName || matchedBrand.name,
      carModelId: prev.carModelId || (matchedModel ? String(matchedModel.id) : ''),
      modelName: prev.modelName || (matchedModel ? matchedModel.name : ''),
      vehicleType: matchedModel?.vehicle_type || prev.vehicleType,
      year: searchParams.get('year') || prev.year,
      mileageKm: searchParams.get('mileage_km') || prev.mileageKm,
      fuelType: (searchParams.get('fuel_type') as SellDraftData['fuelType']) || prev.fuelType,
      transmission:
        (searchParams.get('transmission') as SellDraftData['transmission']) || prev.transmission,
      titleSuffix: prev.titleSuffix || matchedModel?.name || '',
    }));
  }, [meta?.brands, parkVehicleId, searchParams]);

  // Load existing vehicle when editing (?mode=edit&id=...)
  useEffect(() => {
    if (modeParam !== 'edit' || !editIdParam) return;
    setLoadingEdit(true);
    apiRequest<{ vehicle: Vehicle }>(`/vehicles/${editIdParam}`)
      .then(({ vehicle }) => {
        const vd = (vehicle.vehicle_details_json || {}) as Partial<SellDraftData>;
        const ed = (vehicle.equipment_details_json || {}) as Partial<SellDraftData>;
        const cd = (vehicle.contact_details_json || {}) as Partial<SellDraftData>;
        const cs = (vehicle.completed_steps_json || {}) as Partial<SellDraftData['completedSteps']>;

        const brandPrefix = vehicle.brand?.name ? `${vehicle.brand.name} ` : '';
        const titleSuffix = vehicle.title.startsWith(brandPrefix)
          ? vehicle.title.slice(brandPrefix.length)
          : vehicle.title;

        setDraft((prev) => ({
          ...prev,
          ...vd,
          ...ed,
          ...cd,
          vehicleId: vehicle.id,
          sellerType: vehicle.seller_type || prev.sellerType,
          listingType: vehicle.listing_type || 'sale',
          vehicleType: vehicle.vehicle_type,
          brandId: String(vehicle.brand_id),
          brandName: vehicle.brand?.name || '',
          carModelId: String(vehicle.car_model_id),
          modelName: vehicle.car_model?.name || '',
          year: String(vehicle.year),
          month: String(vehicle.first_registration_month || 1),
          mileageKm: String(vehicle.mileage_km),
          doors: (vehicle.doors as SellDraftData['doors']) || prev.doors,
          seats: vehicle.seats ? String(vehicle.seats) : prev.seats,
          bodyType: vehicle.body_type,
          fuelType: vehicle.fuel_type,
          powerValue: vehicle.power_hp ? String(vehicle.power_hp) : prev.powerValue,
          transmission: vehicle.transmission,
          condition: vehicle.condition,
          city: vehicle.city,
          neighborhood: vehicle.neighborhood || '',
          exteriorColor: vehicle.color || ed.exteriorColor || '',
          youtubeUrl: vehicle.youtube_url || '',
          titleSuffix,
          description: vehicle.description || '',
          priceFcfa: vehicle.price_fcfa ? String(vehicle.price_fcfa) : '',
          rentPeriod: vehicle.rent_period || 'day',
          priceType: vehicle.price_type || 'fixe',
          completedSteps: {
            step1: cs.step1 ?? true,
            step2: cs.step2 ?? Boolean(vehicle.features && vehicle.features.length > 0),
            step3: cs.step3 ?? vehicle.price_fcfa >= ((vehicle.listing_type || 'sale') === 'rent' ? 1000 : 100000),
            step4: cs.step4 ?? true,
          },
        }));
        setExistingImages(vehicle.images || []);
        setStage('hub');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Impossible de charger cette annonce.');
      })
      .finally(() => setLoadingEdit(false));
  }, [editIdParam, modeParam]);

  const buildPayload = (status: 'draft' | 'active'): FormData => {
    const fd = new FormData();
    const fullTitle = `${draft.brandName} ${draft.titleSuffix || draft.modelName}`.trim();
    const powerHp =
      draft.powerValue && draft.powerUnit === 'kW'
        ? Math.round(Number(draft.powerValue) * 1.36)
        : Number(draft.powerValue) || null;

    const aggregatedFeatures = Array.from(
      new Set([
        ...draft.assistSystems,
        ...(draft.cruiseControl ? [draft.cruiseControl] : []),
        ...(draft.climatisation ? [draft.climatisation] : []),
        ...(draft.parkingCamera ? ['Caméra de recul'] : []),
        ...(draft.parkingCamera360 ? ['Caméra 360°'] : []),
        ...draft.comfortSeatsOther,
        ...draft.comfortAdditional,
        ...draft.infotainmentMultimedia,
        ...draft.infotainmentControl,
        ...draft.infotainmentConnectivity,
        ...draft.infotainmentInstruments,
        ...draft.extrasTires,
        ...draft.extrasSpecial,
        ...draft.extrasOther,
      ])
    );

    const fields: Record<string, string> = {
      brand_id: draft.brandId,
      car_model_id: draft.carModelId,
      vehicle_type: draft.vehicleType,
      listing_type: draft.listingType,
      title: fullTitle || 'Véhicule',
      description: draft.description,
      youtube_url: draft.youtubeUrl,
      price_fcfa: String(Number(draft.priceFcfa) || 0),
      ...(draft.listingType === 'rent' ? { rent_period: draft.rentPeriod } : {}),
      price_type: draft.priceType,
      seller_type: draft.sellerType,
      status,
      year: draft.year || '2018',
      first_registration_month: draft.month || '1',
      mileage_km: String(Number(draft.mileageKm) || 0),
      fuel_type: draft.fuelType,
      transmission: draft.transmission,
      body_type: draft.bodyType,
      doors: draft.doors,
      seats: draft.seats,
      color: draft.exteriorColor,
      condition: draft.condition,
      city: draft.city || 'Douala',
      neighborhood: draft.neighborhood,
    };

    if (powerHp) fields.power_hp = String(powerHp);
    if (draft.parkVehicleId) fields.park_vehicle_id = draft.parkVehicleId;

    Object.entries(fields).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) fd.append(k, v);
    });

    fd.append('features', JSON.stringify(aggregatedFeatures));
    fd.append(
      'vehicle_details_json',
      JSON.stringify({
        slidingDoor: draft.slidingDoor,
        powerUnit: draft.powerUnit,
        displacementCc: draft.displacementCc,
        operatingHours: draft.operatingHours,
        operatingWeightTons: draft.operatingWeightTons,
        paddleShifters: draft.paddleShifters,
        driveType: draft.driveType,
        emissionClass: draft.emissionClass,
        ecoBadge: draft.ecoBadge,
        particulateFilter: draft.particulateFilter,
        startStop: draft.startStop,
        consumptionCombined: draft.consumptionCombined,
        consumptionUrban: draft.consumptionUrban,
        consumptionExtra: draft.consumptionExtra,
        co2Emission: draft.co2Emission,
        ownersCount: draft.ownersCount,
        damagedVehicle: draft.damagedVehicle,
        accidentVehicle: draft.accidentVehicle,
        drivable: draft.drivable,
        nonSmoker: draft.nonSmoker,
        huMonth: draft.huMonth,
        huYear: draft.huYear,
        fullServiceHistory: draft.fullServiceHistory,
        warranty: draft.warranty,
      })
    );
    fd.append(
      'equipment_details_json',
      JSON.stringify({
        exteriorColor: draft.exteriorColor,
        metallic: draft.metallic,
        interiorMaterial: draft.interiorMaterial,
        interiorColor: draft.interiorColor,
        assistSystems: draft.assistSystems,
        cruiseControl: draft.cruiseControl,
        speedLimiter: draft.speedLimiter,
        distanceWarning: draft.distanceWarning,
        airbags: draft.airbags,
        isofix: draft.isofix,
        isofixPassenger: draft.isofixPassenger,
        headlights: draft.headlights,
        headlightWasher: draft.headlightWasher,
        glareFreeHighBeam: draft.glareFreeHighBeam,
        highBeamAssist: draft.highBeamAssist,
        daytimeLights: draft.daytimeLights,
        corneringLights: draft.corneringLights,
        fogLights: draft.fogLights,
        alarmSystem: draft.alarmSystem,
        immobilizer: draft.immobilizer,
        climatisation: draft.climatisation,
        auxHeating: draft.auxHeating,
        heatedWindshield: draft.heatedWindshield,
        heatedSteeringWheel: draft.heatedSteeringWheel,
        parkingAuto: draft.parkingAuto,
        parkingAcousticFront: draft.parkingAcousticFront,
        parkingAcousticRear: draft.parkingAcousticRear,
        parkingCamera: draft.parkingCamera,
        parkingCamera360: draft.parkingCamera360,
        heatedSeatsFront: draft.heatedSeatsFront,
        heatedSeatsRear: draft.heatedSeatsRear,
        electricSeatsFront: draft.electricSeatsFront,
        electricSeatsRear: draft.electricSeatsRear,
        comfortSeatsOther: draft.comfortSeatsOther,
        comfortAdditional: draft.comfortAdditional,
        infotainmentMultimedia: draft.infotainmentMultimedia,
        infotainmentControl: draft.infotainmentControl,
        infotainmentConnectivity: draft.infotainmentConnectivity,
        infotainmentInstruments: draft.infotainmentInstruments,
        extrasTires: draft.extrasTires,
        breakdownAssist: draft.breakdownAssist,
        tirePressureMonitor: draft.tirePressureMonitor,
        extrasSpecial: draft.extrasSpecial,
        towBar: draft.towBar,
        extrasOther: draft.extrasOther,
      })
    );
    fd.append(
      'contact_details_json',
      JSON.stringify({
        salutation: draft.salutation,
        firstName: draft.firstName,
        lastName: draft.lastName,
        showNameInAd: draft.showNameInAd,
        postalCode: draft.postalCode,
        street: draft.street,
        streetNumber: draft.streetNumber,
        country: draft.country,
        phoneCountryCode: draft.phoneCountryCode,
        phoneNumber: draft.phoneNumber,
        phoneReachability: draft.phoneReachability,
        protectedAvailability: draft.protectedAvailability,
      })
    );
    fd.append('completed_steps_json', JSON.stringify(draft.completedSteps));

    if (removedImageIds.length > 0) {
      fd.append('remove_image_ids', JSON.stringify(removedImageIds));
    }
    newFiles.forEach((file) => fd.append('images[]', file));

    return fd;
  };

  const submitListing = async (targetStatus: 'draft' | 'active') => {
    if (!token) {
      navigate('/connexion?redirect=%2Fvendre');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const fd = buildPayload(targetStatus);
      const endpoint = draft.vehicleId ? `/vehicles/${draft.vehicleId}` : '/vehicles';
      const res = await apiRequest<{ vehicle: Vehicle }>(endpoint, {
        method: 'POST',
        body: fd,
      });

      if (targetStatus === 'draft') {
        navigate('/compte?tab=listings');
      } else {
        navigate(`/vehicule/${res.vehicle.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingEdit) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-gray-400">
        Chargement de votre annonce...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => {
          if (stage === 'express') setStage('start');
          else if (stage === 'seller_type') setStage('express');
          else if (stage === 'hub' && !draft.vehicleId) setStage('seller_type');
          else navigate(-1);
        }}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-300 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour</span>
      </button>

      {parkVehicleId && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Véhicule issu de votre Mon Parc : le badge « Historique suivi MboaAuto » sera
            automatiquement affiché sur votre annonce.
          </span>
        </div>
      )}

      {stage === 'start' && (
        <SellPreFlow
          draft={draft}
          setDraft={setDraft}
          meta={meta}
          user={user}
          isDirectSaleIntent={isDirectSaleIntent}
          onContinue={() => setStage('express')}
        />
      )}

      {stage === 'express' && (
        <DirectSaleFlow
          draft={draft}
          user={user}
          token={token}
          onAuthRequired={() => navigate('/connexion?redirect=%2Fvendre')}
          onCreateAd={() => setStage('seller_type')}
          onBack={() => setStage('start')}
        />
      )}

      {(stage === 'seller_type' || stage === 'hub') && (
        <ListingHubWizard
          showSellerTypeScreen={stage === 'seller_type'}
          onConfirmSellerType={() => setStage('hub')}
          draft={draft}
          setDraft={setDraft}
          meta={meta}
          newFiles={newFiles}
          setNewFiles={setNewFiles}
          existingImages={existingImages}
          onRemoveExistingImage={(id) => {
            setExistingImages((prev) => prev.filter((img) => img.id !== id));
            setRemovedImageIds((prev) => [...prev, id]);
          }}
          saving={saving}
          error={error}
          onSaveDraft={() => submitListing('draft')}
          onPublishOrUpdate={() => submitListing('active')}
          isEditMode={Boolean(draft.vehicleId)}
        />
      )}
    </div>
  );
}
