import type { NavigatorScreenParams } from '@react-navigation/native';
import type { GaragePartner, SellerProfileResponse, VehicleSearchFilters } from '../types';

export interface SellTabParams {
  editVehicleId?: number;
  parkVehicle?: {
    id: number;
    brand_name: string;
    model_name: string;
    year?: number | null;
    mileage_km?: number | null;
    fuel_type?: string | null;
    transmission?: string | null;
  };
  nonce?: number;
  initialListingType?: 'sale' | 'rent';
}

export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab:
    | {
        initialFilters?: VehicleSearchFilters;
        focusSearch?: boolean;
        focusNonce?: number;
      }
    | undefined;
  PartsTab: undefined;
  SellTab: SellTabParams | undefined;
  ParkTab: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Account: undefined;
  Favorites: undefined;
  SearchResults: { filters: VehicleSearchFilters; title?: string };
  DetailedSearch: { initialFilters?: VehicleSearchFilters };
  VehicleDetail: { vehicleId: number };
  Login: { initialMode?: 'login' | 'register' } | undefined;
  ParkVehicleDetail: { parkVehicleId: number };
  ParkVehiclePublic: { vehicleCode: string };
  Quotes: { initialScope?: 'created' | 'received' } | undefined;
  Invoices: undefined;
  Works: undefined;
  Expenses: undefined;
  Notifications: undefined;
  Advice: undefined;
  MyVehicles: undefined;
  Inquiries: undefined;
  Garages: undefined;
  GarageDetail: { garageId: number; initialGarage?: GaragePartner };
  SellerProfile: {
    userId: number;
    initialName?: string;
    initialSeller?: Partial<SellerProfileResponse['seller']>;
  };
  DirectSale: undefined;
  SellVehicle: SellTabParams | undefined;
  Services: undefined;
  SparePartsHome: undefined;
  SparePartDetail: { sparePartId: number };
  SparePartSell: { initialListingType?: 'sale' | 'rent' } | undefined;
};
