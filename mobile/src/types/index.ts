export type Lang = 'fr' | 'en';
export type ThemeMode = 'system' | 'dark' | 'light';
export type ResolvedTheme = 'dark' | 'light';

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
  youtube_url?: string | null;
  price_fcfa: number;
  rent_period?: 'day' | 'week' | 'month' | null;
  price_type?: 'fixe' | 'negociable' | null;
  seller_type?: 'particulier' | 'commercial' | null;
  price_rating: 'very_good' | 'good' | 'fair';
  year: number;
  first_registration_month?: number | null;
  mileage_km: number;
  fuel_type: 'essence' | 'diesel' | 'hybride' | 'electrique' | 'autre';
  transmission: 'manuelle' | 'automatique' | 'semi_automatique';
  body_type: string;
  doors?: string | null;
  seats?: number | null;
  power_hp: number | null;
  color: string | null;
  condition: 'occasion_cameroun' | 'import_europe' | 'neuf';
  city: string;
  neighborhood: string | null;
  features: string[] | null;
  has_verified_history?: boolean;
  vehicle_details_json?: Record<string, unknown> | null;
  equipment_details_json?: Record<string, unknown> | null;
  contact_details_json?: Record<string, unknown> | null;
  completed_steps_json?: Record<string, boolean> | null;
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
  body_types: { value: string; label_fr: string; label_en: string; count?: number }[];
  heavy_machinery_body_types?: { value: string; label_fr: string; label_en: string; count?: number }[];
  moto_body_types?: { value: string; label_fr: string; label_en: string; count?: number }[];
  camper_body_types?: { value: string; label_fr: string; label_en: string; count?: number }[];
  conditions: { value: string; label_fr: string; label_en: string }[];
}

export interface VehicleSearchFilters {
  q?: string;
  listing_type?: string;
  vehicle_type?: string;
  brand_id?: string;
  exclude_brand_id?: string;
  car_model_id?: string;
  exclude_car_model_id?: string;
  variant?: string;
  price_min?: string;
  price_max?: string;
  year_min?: string;
  year_max?: string;
  mileage_min?: string;
  mileage_max?: string;
  power_min?: string;
  power_max?: string;
  fuel_type?: string;
  transmission?: string;
  body_type?: string;
  condition?: string;
  color?: string;
  feature?: string;
  city?: string;
  account_type?: string;
  sort?: string;
  featured?: string;
  ev?: string;
  verified?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface SavedSearch {
  id: number;
  name: string;
  filters_json: Record<string, string>;
  created_at: string;
}

export interface GaragePartner {
  id: number;
  user_id?: number;
  name: string;
  company_name: string | null;
  city: string;
  address?: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  description?: string | null;
  specialties?: string[] | null;
  vehicle_types?: string[] | null;
  photo_path?: string | null;
  opening_hours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_verified: boolean;
  is_garage: boolean;
  garage_specialties: string[] | null;
  garage_address: string | null;
  garage_description: string | null;
  garage_photo_path: string | null;
  owner?: {
    id: number;
    name: string;
    client_code?: string | null;
  } | null;
  created_at?: string;
}

export interface SellerProfileResponse {
  seller: {
    id: number;
    name: string;
    company_name: string | null;
    account_type?: string | null;
    city: string | null;
    phone: string | null;
    whatsapp_number: string | null;
    is_verified: boolean;
    is_garage: boolean;
    garage_specialties: string[] | null;
    garage_address: string | null;
    garage_description: string | null;
    garage_photo_path: string | null;
    created_at?: string | null;
  };
  vehicles: Vehicle[];
  spare_parts: SparePart[];
  stats: {
    vehicles_count: number;
    spare_parts_count: number;
    total_listings: number;
  };
}

export interface GarageDetailResponse {
  garage: GaragePartner;
  stats: {
    vehicles_count: number;
    spare_parts_count: number;
    quotes_count?: number;
    appointments_count?: number;
  };
}

export interface GarageAppointment {
  id: number;
  garage_id: number;
  client_id: number;
  park_vehicle_id: number | null;
  specialty: string;
  preferred_date: string;
  message: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  garage?: {
    id: number;
    name: string;
    company_name: string | null;
    city: string;
    phone: string | null;
    whatsapp_number: string | null;
    garage_address: string | null;
  };
  client?: {
    id: number;
    name: string;
    phone: string | null;
    whatsapp_number: string | null;
    client_code?: string | null;
  } | null;
  park_vehicle?: {
    id: number;
    vehicle_code: string;
    brand_name: string;
    model_name: string;
    plate_number: string | null;
  } | null;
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

export interface PublicParkVehicle {
  id: number;
  vehicle_code: string;
  brand_name: string;
  model_name: string;
  plate_number: string | null;
  year: number | null;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  color: string | null;
  photo_path: string | null;
  insurance_expires_at: string | null;
  technical_visit_expires_at: string | null;
  vignette_expires_at: string | null;
  next_oil_change_date: string | null;
  next_oil_change_km: number | null;
  owner: {
    name: string;
    city: string | null;
    account_type: string;
    is_verified: boolean;
  } | null;
}

export interface PublicParkHistoryPayload {
  vehicle: PublicParkVehicle;
  validated_quotes: Quote[];
  work_orders: WorkOrder[];
  replaced_parts: QuoteItem[];
  constats: VehicleConstat[];
  summary: {
    interventions_count: number;
    replaced_parts_count: number;
    constats_count: number;
  };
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

export interface ParkClientOption {
  id: number;
  name: string;
  company_name: string | null;
  client_code: string;
  phone: string | null;
  city?: string | null;
  park_vehicles_count?: number;
}

export interface ParkVehicleOption {
  id: number;
  vehicle_code: string;
  brand_name: string;
  model_name: string;
  plate_number: string | null;
  year: number | null;
  mileage_km: number;
  fuel_type: string;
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
}

export interface InspectionRequest {
  id: number;
  vehicle_id: number;
  buyer_id: number;
  inspector_id: number | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  buyer_notes: string | null;
  inspector_recommendation: 'recommended' | 'with_reserves' | 'not_recommended' | null;
  completed_at: string | null;
  created_at?: string;
  vehicle?: {
    id: number;
    title: string;
    price_fcfa: number;
    city: string;
    year: number;
  };
  buyer?: User;
  inspector?: User;
  constat?: VehicleConstat | null;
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

export interface SparePartSearchFilters {
  q?: string;
  part_type?: string;
  vehicle_category?: string;
  manufacturer?: string;
  compatible_brand?: string;
  condition?: string;
  city?: string;
  price_max?: string;
  featured?: string;
  sort?: string;
}
