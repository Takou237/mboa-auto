export interface SellDraftData {
  vehicleId?: number;
  parkVehicleId?: string;
  sellerType: 'particulier' | 'commercial';
  listingType: 'sale' | 'rent';
  vehicleType: 'car' | 'pickup' | 'moto' | 'utility' | 'camper' | 'heavy_machinery';
  brandId: string;
  brandName: string;
  carModelId: string;
  modelName: string;
  year: string;
  month: string;
  mileageKm: string;
  doors: '2/3' | '4/5' | '6/7' | '';
  slidingDoor: string;
  seats: string;
  bodyType:
    | 'berline'
    | 'suv'
    | 'pickup'
    | 'citadine'
    | 'utilitaire'
    | 'coupe'
    | 'moto'
    | 'pelle'
    | 'bulldozer'
    | 'chargeuse'
    | 'grue'
    | 'compacteur'
    | 'niveleuse'
    | 'chariot_elevateur'
    | 'trancheuse'
    | 'foreuse'
    | 'engin_autre';
  fuelType: 'essence' | 'diesel' | 'hybride' | 'electrique' | 'autre';
  powerValue: string;
  powerUnit: 'ch' | 'kW';
  displacementCc: string;
  operatingHours: string;
  operatingWeightTons: string;
  transmission: 'manuelle' | 'automatique' | 'semi_automatique';
  paddleShifters: boolean;
  driveType: string;
  emissionClass: string;
  ecoBadge: string;
  particulateFilter: boolean;
  startStop: boolean;
  consumptionCombined: string;
  consumptionUrban: string;
  consumptionExtra: string;
  co2Emission: string;
  condition: 'occasion_cameroun' | 'import_europe' | 'neuf';
  ownersCount: string;
  damagedVehicle: 'non' | 'oui' | '';
  accidentVehicle: 'non' | 'oui' | '';
  drivable: 'oui' | 'non';
  nonSmoker: boolean;
  huMonth: string;
  huYear: string;
  fullServiceHistory: boolean;
  warranty: boolean;
  saleTiming: 'asap' | 'months' | 'unsure';
  city: string;
  neighborhood: string;
  postalCode: string;
  street: string;
  streetNumber: string;
  country: string;

  // Step 2: Equipement
  exteriorColor: string;
  metallic: boolean;
  interiorMaterial: string;
  interiorColor: string;
  assistSystems: string[];
  cruiseControl: string;
  speedLimiter: boolean;
  distanceWarning: boolean;
  airbags: string;
  isofix: boolean;
  isofixPassenger: boolean;
  headlights: string;
  headlightWasher: boolean;
  glareFreeHighBeam: boolean;
  highBeamAssist: boolean;
  daytimeLights: string;
  corneringLights: string;
  fogLights: boolean;
  alarmSystem: boolean;
  immobilizer: boolean;
  climatisation: string;
  auxHeating: boolean;
  heatedWindshield: boolean;
  heatedSteeringWheel: boolean;
  parkingAuto: boolean;
  parkingAcousticFront: boolean;
  parkingAcousticRear: boolean;
  parkingCamera: boolean;
  parkingCamera360: boolean;
  heatedSeatsFront: boolean;
  heatedSeatsRear: boolean;
  electricSeatsFront: boolean;
  electricSeatsRear: boolean;
  comfortSeatsOther: string[];
  comfortAdditional: string[];
  infotainmentMultimedia: string[];
  infotainmentControl: string[];
  infotainmentConnectivity: string[];
  infotainmentInstruments: string[];
  extrasTires: string[];
  breakdownAssist: string;
  tirePressureMonitor: boolean;
  extrasSpecial: string[];
  towBar: string;
  extrasOther: string[];

  // Step 3: Détails
  youtubeUrl: string;
  titleSuffix: string;
  description: string;
  priceFcfa: string;
  rentPeriod: 'day' | 'week' | 'month';
  priceType: 'fixe' | 'negociable';

  // Step 4: Contact
  salutation: string;
  firstName: string;
  lastName: string;
  showNameInAd: boolean;
  phoneCountryCode: string;
  phoneNumber: string;
  phoneReachability: 'none' | 'public' | 'protected';
  protectedAvailability: string;

  // Step completion flags
  completedSteps: {
    step1: boolean;
    step2: boolean;
    step3: boolean;
    step4: boolean;
  };
}

export function createInitialSellDraft(userName = '', city = 'Douala', phone = ''): SellDraftData {
  const parts = userName.trim().split(/\s+/);
  const firstName = parts[0] || '';
  const lastName = parts.slice(1).join(' ') || '';

  return {
    sellerType: 'particulier',
    listingType: 'sale',
    vehicleType: 'car',
    brandId: '',
    brandName: '',
    carModelId: '',
    modelName: '',
    year: '2018',
    month: '11',
    mileageKm: '',
    doors: '4/5',
    slidingDoor: '',
    seats: '5',
    bodyType: 'berline',
    fuelType: 'essence',
    powerValue: '',
    powerUnit: 'ch',
    displacementCc: '',
    operatingHours: '',
    operatingWeightTons: '',
    transmission: 'automatique',
    paddleShifters: false,
    driveType: '',
    emissionClass: '',
    ecoBadge: '',
    particulateFilter: false,
    startStop: false,
    consumptionCombined: '',
    consumptionUrban: '',
    consumptionExtra: '',
    co2Emission: '',
    condition: 'occasion_cameroun',
    ownersCount: '',
    damagedVehicle: 'non',
    accidentVehicle: 'non',
    drivable: 'oui',
    nonSmoker: false,
    huMonth: '',
    huYear: '',
    fullServiceHistory: false,
    warranty: false,
    saleTiming: 'asap',
    city: city || 'Douala',
    neighborhood: '',
    postalCode: '',
    street: '',
    streetNumber: '',
    country: 'Cameroun',

    exteriorColor: '',
    metallic: false,
    interiorMaterial: '',
    interiorColor: '',
    assistSystems: [],
    cruiseControl: '',
    speedLimiter: false,
    distanceWarning: false,
    airbags: '',
    isofix: false,
    isofixPassenger: false,
    headlights: '',
    headlightWasher: false,
    glareFreeHighBeam: false,
    highBeamAssist: false,
    daytimeLights: '',
    corneringLights: '',
    fogLights: false,
    alarmSystem: false,
    immobilizer: false,
    climatisation: '',
    auxHeating: false,
    heatedWindshield: false,
    heatedSteeringWheel: false,
    parkingAuto: false,
    parkingAcousticFront: false,
    parkingAcousticRear: false,
    parkingCamera: false,
    parkingCamera360: false,
    heatedSeatsFront: false,
    heatedSeatsRear: false,
    electricSeatsFront: false,
    electricSeatsRear: false,
    comfortSeatsOther: [],
    comfortAdditional: [],
    infotainmentMultimedia: [],
    infotainmentControl: [],
    infotainmentConnectivity: [],
    infotainmentInstruments: [],
    extrasTires: [],
    breakdownAssist: '',
    tirePressureMonitor: false,
    extrasSpecial: [],
    towBar: '',
    extrasOther: [],

    youtubeUrl: '',
    titleSuffix: '',
    description: '',
    priceFcfa: '',
    rentPeriod: 'day',
    priceType: 'fixe',

    salutation: 'M.',
    firstName,
    lastName,
    showNameInAd: false,
    phoneCountryCode: '+237',
    phoneNumber: phone || '',
    phoneReachability: 'public',
    protectedAvailability: 'Tous les jours de 8h à 21h.',

    completedSteps: {
      step1: false,
      step2: false,
      step3: false,
      step4: false,
    },
  };
}

export function estimateVehiclePriceFcfa(draft: SellDraftData): number {
  const yearNum = Number(draft.year) || 2016;
  const kmNum = Number(draft.mileageKm) || 85000;
  const age = Math.max(0, 2026 - yearNum);
  const base = draft.vehicleType === 'pickup' ? 14500000 : draft.vehicleType === 'moto' ? 1200000 : 9500000;
  const yearFactor = Math.max(0.32, 1 - age * 0.055);
  const kmFactor = Math.max(0.45, 1 - (kmNum / 350000) * 0.4);
  const raw = Math.round((base * yearFactor * kmFactor) / 50000) * 50000;
  return Math.max(850000, raw);
}
