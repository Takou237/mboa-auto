export function getYearOptions(maxYear = new Date().getFullYear(), minYear = 1900): string[] {
  const years: string[] = [];
  for (let y = maxYear; y >= minYear; y--) {
    years.push(String(y));
  }
  return years;
}

export const MONTHS_FR = [
  { value: '1', label: 'Janvier' },
  { value: '2', label: 'Février' },
  { value: '3', label: 'Mars' },
  { value: '4', label: 'Avril' },
  { value: '5', label: 'Mai' },
  { value: '6', label: 'Juin' },
  { value: '7', label: 'Juillet' },
  { value: '8', label: 'Août' },
  { value: '9', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
];

export const DOORS_OPTIONS = ['2/3', '4/5', '6/7'] as const;

export const SLIDING_DOOR_OPTIONS = [
  'Aucune',
  'Porte coulissante droite',
  'Porte coulissante gauche',
  'Portes coulissantes des deux côtés',
];

export const DRIVE_TYPE_OPTIONS = [
  'Traction avant',
  'Propulsion arrière',
  'Transmission intégrale (4x4)',
];

export const EMISSION_CLASSES = [
  'Euro 6',
  'Euro 5',
  'Euro 4',
  'Euro 3',
  'Euro 2',
  'Euro 1',
];

export const ECO_BADGES = [
  '4 (Vert)',
  '3 (Jaune)',
  '2 (Rouge)',
  '1 (Aucun)',
];

export const VEHICLE_TYPE_CONDITION_OPTIONS = [
  { value: 'occasion_cameroun', label: 'Véhicule d’occasion (Cameroun)' },
  { value: 'import_europe', label: 'Importation / Arrivage Europe' },
  { value: 'neuf', label: 'Véhicule neuf' },
];

export const EXTERIOR_COLORS = [
  { name: 'Beige', hex: '#D8C39E' },
  { name: 'Or', hex: '#C7A929' },
  { name: 'Rouge', hex: '#DC2626' },
  { name: 'Blanc', hex: '#F9FAFB' },
  { name: 'Bleu', hex: '#2563EB' },
  { name: 'Gris', hex: '#9CA3AF' },
  { name: 'Noir', hex: '#1F2937' },
  { name: 'Brun', hex: '#784F2A' },
  { name: 'Vert', hex: '#65A30D' },
  { name: 'Argent', hex: '#D1D5DB' },
  { name: 'Jaune', hex: '#EAB308' },
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Violet', hex: '#7C3AED' },
];

export const INTERIOR_MATERIALS = [
  'Alcantara',
  'Autre',
  'Faux cuir',
  'Tissu / Matériel',
  'Cuir partiel',
  'Velours',
  'Cuir véritable',
];

export const INTERIOR_COLORS = [
  { name: 'Autre', hex: 'linear-gradient(135deg,#ef4444,#eab308,#22c55e,#3b82f6)' },
  { name: 'Bleu', hex: '#2563EB' },
  { name: 'Gris', hex: '#9CA3AF' },
  { name: 'Noir', hex: '#1F2937' },
  { name: 'Beige', hex: '#D8C39E' },
  { name: 'Brun', hex: '#784F2A' },
  { name: 'Rouge', hex: '#DC2626' },
];

export const SECURITY_ASSIST_SYSTEMS = [
  'Système de freinage antiblocage (ABS)',
  'Programme de stabilité électronique (ESP)',
  'Contrôle de traction (ASR)',
  'Aide au démarrage en côte',
  'Avertissement concernant la fatigue',
  'Assistance au maintien de voie',
  'Assistance angle mort',
  'Rétroviseur intérieur à atténuation automatique',
  'Assistant de vision nocturne',
  'Assistance au freinage d’urgence',
  'Système d’appel d’urgence',
  'Reconnaissance des panneaux de signalisation',
];

export const CRUISE_CONTROL_OPTIONS = [
  'Régulateur de vitesse',
  'Régulateur de vitesse adaptatif',
  'Aucun',
];

export const AIRBAGS_OPTIONS = [
  'Airbags frontaux',
  'Airbags frontaux et latéraux',
  'Airbags frontaux, latéraux et autres',
];

export const HEADLIGHT_OPTIONS = [
  'Phares halogènes',
  'Phares Xénon',
  'Phares Bi-Xénon',
  'Phares LED',
  'Phares Laser',
];

export const DAYTIME_LIGHTS_OPTIONS = [
  'Feux de jour',
  'Feux de jour à LED',
];

export const CORNERING_LIGHTS_OPTIONS = [
  'Feux de virage',
  'Feux de virage adaptatifs',
];

export const CLIMATISATION_OPTIONS = [
  'Pas de climatisation',
  'Climatisation manuelle',
  'Climatisation automatique',
  'Climatisation automatique 2 zones',
  'Climatisation automatique 3 zones / 4 zones',
];

export const COMFORT_SEATS_OTHER = [
  'Sièges sport',
  'Accoudoir',
  'Soutien lombaire',
  'Sièges de massage',
  'Réglage électrique du siège avec fonction mémoire',
  'Ventilation des sièges',
  'Siège passager rabattable',
];

export const COMFORT_ADDITIONAL = [
  'Lève-vitres électriques',
  'Rétroviseurs latéraux électriques',
  'Hayon électrique',
  'Verrouillage centralisé',
  'Verrouillage centralisé sans clé',
  'Capteur de lumière',
  'Capteur de pluie',
  'Direction assistée',
  'Éclairage ambiant',
  'Volant en cuir',
];

export const INFOTAINMENT_MULTIMEDIA = [
  'Tuner / Radio',
  'Radio numérique DAB',
  'Lecteur CD',
  'TV',
  'Système de navigation',
  'Système audio',
];

export const INFOTAINMENT_CONTROL = [
  'Écran tactile',
  'Commande vocale',
  'Volant multifonction',
  'Système mains libres',
];

export const INFOTAINMENT_CONNECTIVITY = [
  'USB',
  'Bluetooth',
  'Apple CarPlay',
  'Android Auto',
  'Point d’accès Wi-Fi',
  'Streaming musical intégré',
  'Recharge par induction pour smartphones',
];

export const INFOTAINMENT_INSTRUMENTS = [
  'Ordinateur de bord',
  'Affichage tête haute',
  'Tableau de bord entièrement numérique',
];

export const EXTRAS_TIRES = [
  'Jantes en alliage',
  'Pneus d’été',
  'Pneus d’hiver',
  'Pneus toutes saisons',
];

export const BREAKDOWN_ASSIST_OPTIONS = [
  'Roue de secours',
  'Galette de secours',
  'Kit de dépannage',
];

export const EXTRAS_SPECIAL = [
  'Pack hiver',
  'Pack fumeur',
  'Pack sportif',
  'Suspension sport',
  'Suspension pneumatique',
];

export const TOW_BAR_OPTIONS = [
  'Attelage fixe',
  'Attelage amovible',
  'Attelage pivotant',
];

export const EXTRAS_OTHER = [
  'Cloison du compartiment à bagages',
  'Sac à skis',
  'Toit ouvrant',
  'Toit panoramique',
  'Barres de toit',
  'Accessible aux personnes handicapées',
  'Taxi',
];
