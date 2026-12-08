export type Lang = 'fr' | 'en';

export interface User {
  id: number;
  client_code?: string;
  name: string;
  email: string;
  phone: string | null;
  whatsapp_number: string | null;
  city: string;
  account_type: 'particulier' | 'concessionnaire';
  company_name: string | null;
  is_verified: boolean;
  newsletter_opt_in?: boolean;
  is_admin?: boolean;
  is_garage?: boolean;
  garage_specialties?: string[] | null;
  garage_address?: string | null;
  garage_description?: string | null;
  garage_photo_path?: string | null;
  created_at?: string;
}

export interface Garage {
  id: number;
  user_id: number;
  name: string;
  company_name?: string | null;
  city: string;
  address?: string | null;
  garage_address?: string | null;
  phone?: string | null;
  whatsapp_number?: string | null;
  description?: string | null;
  garage_description?: string | null;
  specialties?: string[] | null;
  garage_specialties?: string[] | null;
  vehicle_types?: string[] | null;
  photo_path?: string | null;
  garage_photo_path?: string | null;
  opening_hours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_verified: boolean;
  owner?: {
    id: number;
    name: string;
    client_code?: string;
  } | null;
  created_at?: string;
}

export interface CarModel {
  id: number;
  brand_id: number;
  name: string;
  slug: string;
  vehicle_type?: 'car' | 'pickup' | 'moto' | 'utility' | 'camper' | 'heavy_machinery';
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
  vehicle_type: 'car' | 'pickup' | 'moto' | 'utility' | 'camper' | 'heavy_machinery';
  listing_type?: 'sale' | 'rent';
  title: string;
  description: string | null;
  price_fcfa: number;
  rent_period?: 'day' | 'week' | 'month' | null;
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
  seller_type?: 'particulier' | 'commercial';
  price_type?: 'fixe' | 'negociable';
  first_registration_month?: number | null;
  doors?: string | null;
  seats?: number | null;
  youtube_url?: string | null;
  vehicle_details_json?: Record<string, unknown> | null;
  equipment_details_json?: Record<string, unknown> | null;
  contact_details_json?: Record<string, unknown> | null;
  completed_steps_json?: Record<string, boolean> | null;
  is_featured: boolean;
  has_verified_history?: boolean;
  park_vehicle_id?: number | null;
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
  body_types: { value: string; label_fr: string; label_en: string; count?: number }[];
  heavy_machinery_body_types?: { value: string; label_fr: string; label_en: string; count?: number }[];
  moto_body_types?: { value: string; label_fr: string; label_en: string; count?: number }[];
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
  read_at?: string | null;
  created_at: string;
  vehicle?: {
    id: number;
    title: string;
    price_fcfa: number;
    status: 'active' | 'sold' | 'draft';
  };
}

export interface ParkVehicle {
  id: number;
  user_id: number;
  vehicle_code: string;
  brand_name: string;
  model_name: string;
  plate_number: string | null;
  year: number | null;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  color: string | null;
  vin: string | null;
  photo_path: string | null;
  insurance_expires_at: string | null;
  technical_visit_expires_at: string | null;
  vignette_expires_at: string | null;
  next_oil_change_date: string | null;
  next_oil_change_km: number | null;
  notes: string | null;
  created_at: string;
  validated_quotes_count?: number;
  pending_quotes_count?: number;
  constats_count?: number;
  expenses_count?: number;
}

export interface VehicleConstat {
  id: number;
  park_vehicle_id: number | null;
  author_id: number;
  type: 'written' | 'audio' | 'mixed';
  title: string;
  description: string | null;
  audio_path: string | null;
  audio_duration_sec: number | null;
  mileage_at_constat: number | null;
  constat_date: string | null;
  created_at: string;
  author?: {
    id: number;
    name: string;
    company_name?: string | null;
  };
}

export interface QuoteHeader {
  id?: number;
  user_id?: number;
  company_name: string;
  activity_label: string | null;
  logo_path: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  tax_id: string | null;
  footer_note: string | null;
}

export interface QuoteItem {
  id?: number;
  quote_id?: number;
  designation: string;
  item_type: 'part' | 'labor';
  work_category?: string | null;
  quantity: number;
  unit_price_fcfa: number;
  total_price_fcfa?: number;
  is_part_replaced: boolean;
  quote?: {
    id: number;
    quote_number: string;
    title: string;
    validated_at: string | null;
    work_category: string;
  };
}

export interface Quote {
  id: number;
  quote_number: string;
  author_id: number;
  client_id: number | null;
  park_vehicle_id: number | null;
  constat_id: number | null;
  is_standalone: boolean;
  standalone_client_name: string | null;
  standalone_client_phone: string | null;
  standalone_vehicle_label: string | null;
  title: string;
  work_category: string;
  status: 'draft' | 'pending_validation' | 'validated' | 'rejected' | 'completed';
  total_fcfa: number;
  advance_paid_fcfa: number;
  payment_status: 'unpaid' | 'partial' | 'paid';
  notes: string | null;
  validated_at: string | null;
  updated_count: number;
  created_at: string;
  updated_at: string;
  items: QuoteItem[];
  author?: User & { quote_header?: QuoteHeader | null; quoteHeader?: QuoteHeader | null };
  client?: User | null;
  park_vehicle?: ParkVehicle | null;
  parkVehicle?: ParkVehicle | null;
  constat?: VehicleConstat | null;
}

export interface WorkOrder {
  id: number;
  user_id: number;
  park_vehicle_id: number | null;
  quote_id: number | null;
  category: string;
  title: string;
  description: string | null;
  progress_status: 'planned' | 'in_progress' | 'done';
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  park_vehicle?: ParkVehicle | null;
  parkVehicle?: ParkVehicle | null;
  quote?: {
    id: number;
    quote_number: string;
    total_fcfa: number;
    advance_paid_fcfa: number;
    payment_status: string;
  } | null;
}

export interface Expense {
  id: number;
  user_id: number;
  park_vehicle_id: number | null;
  quote_id: number | null;
  category: string;
  title: string;
  amount_fcfa: number;
  liters?: number | null;
  odometer_km?: number | null;
  expense_date: string;
  notes: string | null;
  created_at: string;
  park_vehicle?: ParkVehicle | null;
  parkVehicle?: ParkVehicle | null;
}

export interface UserNotification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  data_json: Record<string, number | string> | null;
  read_at: string | null;
  created_at: string;
}

export interface AdviceArticle {
  id: number;
  category: string;
  title: string;
  summary: string;
  content: string;
  is_published?: boolean;
  sort_order?: number;
}

export interface HomeCard {
  id: number;
  section: 'selected_category' | 'popular_category' | 'body_type';
  key_slug: string | null;
  title_fr: string;
  title_en: string;
  subtitle_fr: string | null;
  subtitle_en: string | null;
  query_url: string;
  image_url: string | null;
  tint_class: string | null;
  icon_name: string | null;
  tags_fr: string[] | null;
  tags_en: string[] | null;
  sort_order: number;
  is_active: boolean;
}

export interface SiteSettingRow {
  id: number;
  key: string;
  value: string | null;
  type: 'text' | 'textarea' | 'image' | 'boolean' | 'json';
  group: 'general' | 'hero' | 'home' | 'footer' | 'contact';
  label: string;
}

export interface SiteConfig {
  settings: Record<string, string | boolean | string[] | null | undefined>;
  home_cards: {
    selected_category: HomeCard[];
    popular_category: HomeCard[];
    body_type: HomeCard[];
  };
}

export interface AdminDashboardData {
  kpis: {
    users_total: number;
    users_verified: number;
    users_concessionnaires: number;
    users_garages: number;
    users_admins: number;
    vehicles_total: number;
    vehicles_active: number;
    vehicles_sold: number;
    vehicles_draft: number;
    vehicles_featured: number;
    vehicles_views: number;
    vehicles_rent?: number;
    vehicles_sale?: number;
    vehicles_heavy_machinery?: number;
    spare_parts_total?: number;
    spare_parts_active?: number;
    spare_parts_featured?: number;
    saved_searches_total?: number;
    inquiries_total: number;
    appointments_total: number;
    appointments_pending: number;
    inspections_total: number;
    inspections_pending: number;
    park_vehicles_total: number;
    quotes_total: number;
    quotes_validated: number;
    quotes_total_fcfa: number;
    works_total: number;
    expenses_total_fcfa: number;
    brands_total: number;
    models_total: number;
  };
  charts: {
    by_city: { city: string; total: number }[];
    by_fuel: { fuel_type: string; total: number }[];
    by_body: { body_type: string; total: number }[];
  };
  recent: {
    users: User[];
    vehicles: Vehicle[];
    appointments: {
      id: number;
      service_type: string;
      preferred_date: string;
      status: string;
      user?: { id: number; name: string };
      garage?: { id: number; name: string; company_name?: string | null };
    }[];
    quotes: {
      id: number;
      quote_number: string;
      title: string;
      total_fcfa: number;
      status: string;
      author?: { id: number; name: string };
      client?: { id: number; name: string } | null;
    }[];
  };
}

export interface SparePart {
  id: number;
  user_id: number;
  title: string;
  part_type: string;
  vehicle_category?: 'car' | 'moto' | 'utility' | 'heavy_machinery';
  manufacturer: string;
  oem_reference: string | null;
  compatible_brands: string[] | null;
  compatible_models: string | null;
  condition: 'neuf' | 'occasion' | 'reconditionne';
  price_fcfa: number;
  quantity: number;
  city: string;
  neighborhood: string | null;
  contact_phone: string | null;
  description: string | null;
  image_url: string | null;
  is_featured: boolean;
  status: 'active' | 'sold' | 'draft';
  views_count: number;
  created_at: string;
  user?: User;
}

export interface SparePartMeta {
  total_active: number;
  vehicle_categories?: { value: string; label_fr: string; label_en: string; count: number }[];
  part_types: { value: string; label_fr: string; label_en: string; count: number }[];
  manufacturers: { name: string; count: number }[];
  conditions: { value: string; label_fr: string; label_en: string }[];
  cities: { name: string; count: number }[];
}
