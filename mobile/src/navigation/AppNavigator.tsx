import React, { useMemo } from 'react';
import { DefaultTheme, type LinkingOptions, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Car, Cog, Home, PlusCircle, Search, Wrench } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { AccountScreen } from '../screens/AccountScreen';
import { AdviceScreen } from '../screens/AdviceScreen';
import { BrandOffersScreen } from '../screens/BrandOffersScreen';
import { BrandsScreen } from '../screens/BrandsScreen';
import { DetailedSearchScreen } from '../screens/DetailedSearchScreen';
import { ExpensesScreen } from '../screens/ExpensesScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { DirectSaleScreen } from '../screens/DirectSaleScreen';
import { GarageDetailScreen } from '../screens/GarageDetailScreen';
import { GaragesScreen } from '../screens/GaragesScreen';
import { InquiriesScreen } from '../screens/InquiriesScreen';
import { InvoicesScreen } from '../screens/InvoicesScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MyGaragesScreen } from '../screens/MyGaragesScreen';
import { MyVehiclesScreen } from '../screens/MyVehiclesScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ParkScreen } from '../screens/ParkScreen';
import { ParkVehicleDetailScreen } from '../screens/ParkVehicleDetailScreen';
import { ParkVehiclePublicScreen } from '../screens/ParkVehiclePublicScreen';
import { QuotesScreen } from '../screens/QuotesScreen';
import { SearchResultsScreen } from '../screens/SearchResultsScreen';
import { SellChoiceScreen } from '../screens/SellChoiceScreen';
import { SellerProfileScreen } from '../screens/SellerProfileScreen';
import { SellVehicleScreen } from '../screens/SellVehicleScreen';
import { ServicesScreen } from '../screens/ServicesScreen';
import { SparePartDetailScreen } from '../screens/SparePartDetailScreen';
import { SparePartSellScreen } from '../screens/SparePartSellScreen';
import { SparePartsHomeScreen } from '../screens/SparePartsHomeScreen';
import { SparePartsSearchResultsScreen } from '../screens/SparePartsSearchResultsScreen';
import { VehicleDetailScreen } from '../screens/VehicleDetailScreen';
import { WorksScreen } from '../screens/WorksScreen';
import type { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12) + 8;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 56 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.muted,
        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarLabel: t.tabs.home,
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="PartsTab"
        component={SparePartsHomeScreen}
        options={{
          tabBarLabel: t.tabs.parts,
          tabBarIcon: ({ color, size }) => <Cog size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="GaragesTab"
        component={GaragesScreen}
        options={{
          tabBarLabel: t.tabs.garages,
          tabBarIcon: ({ color, size }) => <Wrench size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="SearchTab"
        component={DetailedSearchScreen}
        options={{
          tabBarLabel: t.tabs.search,
          tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="SellTab"
        component={SellChoiceScreen}
        options={{
          tabBarLabel: t.tabs.sell,
          tabBarIcon: ({ color, size }) => <PlusCircle size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ParkTab"
        component={ParkScreen}
        options={{
          tabBarLabel: t.tabs.park,
          tabBarIcon: ({ color, size }) => <Car size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { isDark, colors } = useTheme();
  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: isDark,
      colors: {
        ...DefaultTheme.colors,
        primary: colors.orange,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.orange,
      },
    }),
    [isDark, colors],
  );

  const linking = useMemo<LinkingOptions<RootStackParamList>>(
    () => ({
      prefixes: ['mboaauto://', 'https://mboaauto.cm', 'http://mboaauto.cm'],
      config: {
        screens: {
          ParkVehiclePublic: 'parc-auto/:vehicleCode',
        },
      },
    }),
    [],
  );

  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Account" component={AccountScreen} />
        <Stack.Screen name="Favorites" component={FavoritesScreen} />
        <Stack.Screen name="SearchResults" component={SearchResultsScreen} />
        <Stack.Screen name="DetailedSearch" component={DetailedSearchScreen} />
        <Stack.Screen name="VehicleDetail" component={VehicleDetailScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="ParkVehicleDetail" component={ParkVehicleDetailScreen} />
        <Stack.Screen name="ParkVehiclePublic" component={ParkVehiclePublicScreen} />
        <Stack.Screen name="Quotes" component={QuotesScreen} />
        <Stack.Screen name="Invoices" component={InvoicesScreen} />
        <Stack.Screen name="Works" component={WorksScreen} />
        <Stack.Screen name="Expenses" component={ExpensesScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Advice" component={AdviceScreen} />
        <Stack.Screen name="MyVehicles" component={MyVehiclesScreen} />
        <Stack.Screen name="Inquiries" component={InquiriesScreen} />
        <Stack.Screen name="Garages" component={GaragesScreen} />
        <Stack.Screen name="MyGarages" component={MyGaragesScreen} />
        <Stack.Screen name="GarageDetail" component={GarageDetailScreen} />
        <Stack.Screen name="Brands" component={BrandsScreen} />
        <Stack.Screen name="BrandOffers" component={BrandOffersScreen} />
        <Stack.Screen name="SellerProfile" component={SellerProfileScreen} />
        <Stack.Screen name="SellVehicle" component={SellVehicleScreen} />
        <Stack.Screen name="DirectSale" component={DirectSaleScreen} />
        <Stack.Screen name="Services" component={ServicesScreen} />
        <Stack.Screen name="SparePartsHome" component={SparePartsHomeScreen} />
        <Stack.Screen name="SparePartsSearchResults" component={SparePartsSearchResultsScreen} />
        <Stack.Screen name="SparePartDetail" component={SparePartDetailScreen} />
        <Stack.Screen name="SparePartSell" component={SparePartSellScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
