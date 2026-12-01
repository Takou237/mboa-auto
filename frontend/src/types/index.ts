export type Lang = 'fr' | 'en';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  whatsapp_number: string | null;
  city: string;
  account_type: 'particulier' | 'concessionnaire';
  company_name: string | null;
  is_verified: boolean;
  created_at?: string;
}

export interface CarModel {
  id: number;
  brand_id: number;
  name: string;
  slug: string;
  vehicle_type?: 'car' | 'pickup' | 'moto' | 'utility';
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  is_popular: boolean;
  vehicles_count?: number;
  car_models?: CarModel[];
}

export interface VehicleImage {
  id: number;
  vehicle_id: number;
  path: string;
  is_primary: boolean;
  sort_order: number;
}

export interface Vehicle {
  id: number;
  user_id: number;
  brand_id: number;
  car_model_id: number;
  vehicle_type: 'car' | 'pickup' | 'moto' | 'utility';
  title: string;
  description: string | null;
  price_fcfa: number;
  price_rating: 'very_good' | 'good' | 'fair';
  year: number;
  mileage_km: number;
  fuel_type: 'essence' | 'diesel' | 'hybride' | 'electrique';
  transmission: 'manuelle' | 'automatique';
  body_type: 'berline' | 'suv' | 'pickup' | 'citadine' | 'utilitaire' | 'coupe' | 'moto';
  power_hp: number | null;
  color: string | null;
  condition: 'occasion_cameroun' | 'import_europe' | 'neuf';
  city: string;
  neighborhood: string | null;
  features: string[] | null;
  status: 'active' | 'sold' | 'draft';
  is_featured: boolean;
  views_count: number;
  created_at: string;
  brand?: Brand;
  car_model?: CarModel;
  images?: VehicleImage[];
  user?: User;
}

export interface MetaFilters {
  total_active: number;
  brands: Brand[];
  cities: { name: string; count: number }[];
  fuel_types: { value: string; label_fr: string; label_en: string }[];
  transmissions: { value: string; label_fr: string; label_en: string }[];
  body_types: { value: string; label_fr: string; label_en: string }[];
  conditions: { value: string; label_fr: string; label_en: string }[];
}

export interface SavedSearch {
  id: number;
  name: string;
  filters_json: Record<string, string>;
  created_at: string;
}

export interface Inquiry {
  id: number;
  vehicle_id: number;
  sender_name: string;
  sender_phone: string;
  message: string;
  created_at: string;
  vehicle?: {
    id: number;
    title: string;
    price_fcfa: number;
    status: 'active' | 'sold' | 'draft';
  };
}
