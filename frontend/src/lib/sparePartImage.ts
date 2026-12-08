import type { SparePart } from '../types';

const WHOLE_VEHICLE_URL_FRAGMENTS = [
  'photo-1580273916550',
  'photo-1558981403',
  'photo-1568772585407',
  'photo-1449426468159',
  'photo-1591637333184',
  'photo-1609630875171',
  'photo-1586191582151',
  'photo-1601584115197',
  'photo-1519003722824',
  'photo-1586528116311',
  'photo-1566576912321',
  'photo-1581094288338',
  'photo-1504307651254',
  'photo-1579412690850',
  'photo-1590496793929',
  'photo-1541888946425',
  'photo-1503376780353',
];

const PART_IMAGE_BY_TYPE: Record<string, string> = {
  moteur: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
  freinage: 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Ventilated_2-Piece_Floating_Disc_Curved_Drilled_%26_Slotted_Brake_Rotor.jpg',
  transmission: 'https://upload.wikimedia.org/wikipedia/commons/1/10/Clutch_disc_1.jpg',
  electricite: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Toyota_Wish_Alternator_failure.jpg',
  refroidissement: 'https://upload.wikimedia.org/wikipedia/commons/3/37/Honeycomb_radiator_tubes.jpg',
  suspension: 'https://upload.wikimedia.org/wikipedia/commons/9/9b/Buggy_shock_tower.jpg',
  pneumatiques: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80',
  filtration: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=700&q=80',
  carrosserie: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
};

export function getSparePartImage(part: Pick<SparePart, 'image_url' | 'part_type' | 'title'>): string {
  const url = part.image_url || '';
  const isWholeVehicle = !url || WHOLE_VEHICLE_URL_FRAGMENTS.some((frag) => url.includes(frag));

  if (!isWholeVehicle) {
    return url;
  }

  const titleLower = (part.title || '').toLowerCase();
  if (titleLower.includes('vérin') || titleLower.includes('verin')) {
    return 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Hydraulic_cylinder.JPG';
  }
  if (titleLower.includes('pompe hydraulique')) {
    return 'https://upload.wikimedia.org/wikipedia/commons/d/da/Hydraulic_Motor_side_view.jpg';
  }
  if (titleLower.includes('piston') || titleLower.includes('cylindre')) {
    return 'https://upload.wikimedia.org/wikipedia/commons/5/51/Internal_combustion_engine_pistons_of_partial_cross-sectional_view.jpg';
  }

  return PART_IMAGE_BY_TYPE[part.part_type] || PART_IMAGE_BY_TYPE.moteur;
}
