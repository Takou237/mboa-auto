import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Car, Heart, PlusCircle, Search, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../providers/LanguageProvider';
import { AccountScreen } from '../screens/AccountScreen';
import { AdviceScreen } from '../screens/AdviceScreen';
import { DetailedSearchScreen } from '../screens/DetailedSearchScreen';
import { ExpensesScreen } from '../screens/ExpensesScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { InquiriesScreen } from '../screens/InquiriesScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MyVehiclesScreen } from '../screens/MyVehiclesScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ParkScreen } from '../screens/ParkScreen';
import { ParkVehicleDetailScreen } from '../screens/ParkVehicleDetailScreen';
import { QuotesScreen } from '../screens/QuotesScreen';
import { SearchResultsScreen } from '../screens/SearchResultsScreen';
import { SellVehicleScreen } from '../screens/SellVehicleScreen';
import { VehicleDetailScreen } from '../screens/VehicleDetailScreen';
import { WorksScreen } from '../screens/WorksScreen';
import { COLORS } from '../theme/colors';
import type { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const DarkTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.orange,
    background: COLORS.bg,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.orange,
  },
};

function MainTabs() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12) + 8;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 56 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.orange,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="SearchTab"
        component={HomeScreen}
        options={{
          tabBarLabel: t.tabs.search,
          tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="FavoritesTab"
        component={FavoritesScreen}
        options={{
          tabBarLabel: t.tabs.favorites,
          tabBarIcon: ({ color, size }) => <Heart size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="SellTab"
        component={SellVehicleScreen}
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
      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{
          tabBarLabel: t.tabs.account,
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer theme={DarkTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="SearchResults" component={SearchResultsScreen} />
        <Stack.Screen name="DetailedSearch" component={DetailedSearchScreen} />
        <Stack.Screen name="VehicleDetail" component={VehicleDetailScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="ParkVehicleDetail" component={ParkVehicleDetailScreen} />
        <Stack.Screen name="Quotes" component={QuotesScreen} />
        <Stack.Screen name="Works" component={WorksScreen} />
        <Stack.Screen name="Expenses" component={ExpensesScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Advice" component={AdviceScreen} />
        <Stack.Screen name="MyVehicles" component={MyVehiclesScreen} />
        <Stack.Screen name="Inquiries" component={InquiriesScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
