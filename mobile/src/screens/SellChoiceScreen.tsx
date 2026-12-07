import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  type CompositeNavigationProp,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowRight, Car, KeyRound, Tag, Wrench } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'SellTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function SellChoiceScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProp<MainTabParamList, 'SellTab'>>();
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [itemKind, setItemKind] = useState<'auto' | 'part'>('auto');
  const [actionKind, setActionKind] = useState<'sale' | 'rent'>('sale');

  const editVehicleId = route.params?.editVehicleId;
  const parkVehicle = route.params?.parkVehicle;
  const nonce = route.params?.nonce;

  useEffect(() => {
    if (editVehicleId || parkVehicle) {
      navigation.navigate('SellVehicle', {
        editVehicleId,
        parkVehicle,
        nonce,
      });
    }
  }, [editVehicleId, parkVehicle, nonce, navigation]);

  const handleContinue = () => {
    if (itemKind === 'auto') {
      navigation.navigate('SellVehicle', {
        initialListingType: actionKind,
        nonce: Date.now(),
      });
    } else {
      navigation.navigate('SparePartSell', {
        initialListingType: actionKind,
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Louer ou Vendre' : 'Rent or Sell'}
        subtitle={
          lang === 'fr'
            ? 'Choisissez ce que vous souhaitez publier sur MboaAuto'
            : 'Choose what you want to list on MboaAuto'
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.stepLabel}>
            {lang === 'fr' ? '1. Que souhaitez-vous publier ?' : '1. What do you want to list?'}
          </Text>
          <View style={styles.grid}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.choiceCard, itemKind === 'auto' && styles.choiceCardActive]}
              onPress={() => setItemKind('auto')}
            >
              <View style={[styles.iconBox, itemKind === 'auto' && styles.iconBoxActive]}>
                <Car size={24} color={itemKind === 'auto' ? colors.white : colors.orange} />
              </View>
              <Text style={styles.choiceTitle}>
                {lang === 'fr' ? 'Une Auto' : 'A Vehicle'}
              </Text>
              <Text style={styles.choiceDesc}>
                {lang === 'fr'
                  ? 'Voiture, moto, utilitaire, engin lourd'
                  : 'Car, bike, van, heavy machinery'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.choiceCard, itemKind === 'part' && styles.choiceCardActive]}
              onPress={() => setItemKind('part')}
            >
              <View style={[styles.iconBox, itemKind === 'part' && styles.iconBoxActive]}>
                <Wrench size={24} color={itemKind === 'part' ? colors.white : colors.orange} />
              </View>
              <Text style={styles.choiceTitle}>
                {lang === 'fr' ? 'Une Pièce' : 'A Spare Part'}
              </Text>
              <Text style={styles.choiceDesc}>
                {lang === 'fr'
                  ? 'Moteur, freinage, carrosserie, pneus...'
                  : 'Engine, brakes, body, tires...'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.stepLabel}>
            {lang === 'fr' ? '2. Quel type d’annonce ?' : '2. Listing type?'}
          </Text>
          <View style={styles.grid}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.choiceCard, actionKind === 'sale' && styles.choiceCardActive]}
              onPress={() => setActionKind('sale')}
            >
              <View style={[styles.iconBox, actionKind === 'sale' && styles.iconBoxActive]}>
                <Tag size={22} color={actionKind === 'sale' ? colors.white : colors.orange} />
              </View>
              <Text style={styles.choiceTitle}>{lang === 'fr' ? 'Vendre' : 'Sell'}</Text>
              <Text style={styles.choiceDesc}>
                {lang === 'fr' ? 'Vente directe à un acheteur' : 'Direct sale to a buyer'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.choiceCard, actionKind === 'rent' && styles.choiceCardActive]}
              onPress={() => setActionKind('rent')}
            >
              <View style={[styles.iconBox, actionKind === 'rent' && styles.iconBoxActive]}>
                <KeyRound size={22} color={actionKind === 'rent' ? colors.white : colors.orange} />
              </View>
              <Text style={styles.choiceTitle}>{lang === 'fr' ? 'Louer' : 'Rent'}</Text>
              <Text style={styles.choiceDesc}>
                {lang === 'fr' ? 'Location par jour, semaine ou mois' : 'Daily, weekly or monthly rental'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.continueBtn}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>
            {lang === 'fr'
              ? `${actionKind === 'sale' ? 'Vendre' : 'Louer'} ${itemKind === 'auto' ? 'une auto' : 'une pièce'}`
              : `${actionKind === 'sale' ? 'Sell' : 'Rent'} ${itemKind === 'auto' ? 'a vehicle' : 'a part'}`}
          </Text>
          <ArrowRight size={18} color={colors.white} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 22, paddingBottom: 32 },
  section: { gap: 10 },
  stepLabel: {
    fontSize: 15,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  grid: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  choiceCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  choiceCardActive: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  iconBoxActive: {
    backgroundColor: COLORS.orange,
  },
  choiceTitle: {
    fontSize: 15,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  choiceDesc: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 16,
  },
  continueBtn: {
    marginTop: 4,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orange,
    paddingVertical: 15,
    borderRadius: 14,
  },
  continueText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800' as const,
  },
});
