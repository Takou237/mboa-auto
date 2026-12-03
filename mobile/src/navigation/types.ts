import type { VehicleSearchFilters } from '../types';

export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab:
    | {
        initialFilters?: VehicleSearchFilters;
        focusSearch?: boolean;
        focusNonce?: number;
      }
    | undefined;
  FavoritesTab: undefined;
  SellTab: undefined;
  ParkTab: undefined;
  AccountTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  SearchResults: { filters: VehicleSearchFilters; title?: string };
  DetailedSearch: { initialFilters?: VehicleSearchFilters };
  VehicleDetail: { vehicleId: number };
  Login: { initialMode?: 'login' | 'register' } | undefined;
  ParkVehicleDetail: { parkVehicleId: number };
  Quotes: { initialScope?: 'created' | 'received' } | undefined;
  Works: undefined;
  Expenses: undefined;
  Notifications: undefined;
  Advice: undefined;
  MyVehicles: undefined;
  Inquiries: undefined;
};
