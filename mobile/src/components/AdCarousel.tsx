import React, { useEffect, useMemo, useRef } from 'react';
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import { SafeImage } from './SafeImage';

export interface AdSlide {
  id: string;
  badgeFr: string;
  badgeEn: string;
  titleFr: string;
  titleEn: string;
  subtitleFr: string;
  subtitleEn: string;
  imageUri: string;
  accentColor?: string;
  target:
    | { screen: 'SearchResults'; params?: RootStackParamList['SearchResults'] }
    | { screen: 'SparePartsHome' }
    | { screen: 'Garages' }
    | { screen: 'MainTabs'; params?: RootStackParamList['MainTabs'] }
    | { screen: 'SparePartSell' };
}

const DEFAULT_ADS: AdSlide[] = [
  {
    id: 'mboaauto-main',
    badgeFr: 'Cameroun • Auto & Moto',
    badgeEn: 'Cameroon • Cars & Bikes',
    titleFr: 'MboaAuto.',
    titleEn: 'MboaAuto.',
    subtitleFr: 'Trouvez ou louez le véhicule idéal sur la 1ère place de marché du Cameroun.',
    subtitleEn: 'Find or rent the ideal vehicle on Cameroon’s #1 automotive marketplace.',
    imageUri:
      'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=75',
    target: { screen: 'SearchResults', params: { filters: {} } },
  },
  {
    id: 'mboaauto-rent',
    badgeFr: 'Publicité • Location',
    badgeEn: 'Sponsored • Rental',
    titleFr: 'Louez en 2 clics',
    titleEn: 'Rent in 2 clicks',
    subtitleFr: 'Berlines, SUV, 4x4 et utilitaires disponibles à Douala, Yaoundé et partout au Cameroun.',
    subtitleEn: 'Sedans, SUVs, 4x4s and vans available in Douala, Yaounde and across Cameroon.',
    imageUri:
      'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=75',
    target: { screen: 'SearchResults', params: { filters: { listing_type: 'rent' } } },
  },
  {
    id: 'mboaauto-garages',
    badgeFr: 'Partenaire • Garages',
    badgeEn: 'Partner • Garages',
    titleFr: 'Garages certifiés',
    titleEn: 'Certified Garages',
    subtitleFr: 'Entretien, diagnostic, carnet QR Code et devis rapides chez nos garages partenaires.',
    subtitleEn: 'Maintenance, diagnostics, QR service log and fast quotes at partner garages.',
    imageUri:
      'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=75',
    target: { screen: 'Garages' },
  },
  {
    id: 'mboaauto-parts',
    badgeFr: 'Espace Pub • Pièces',
    badgeEn: 'Ad Space • Parts',
    titleFr: 'Pièces d’origine',
    titleEn: 'Genuine Parts',
    subtitleFr: 'Moteur, freinage, suspension et carrosserie pour autos, motos et engins lourds.',
    subtitleEn: 'Engine, braking, suspension and body parts for cars, bikes and heavy machinery.',
    imageUri:
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=75',
    target: { screen: 'SparePartsHome' },
  },
];

interface AdCarouselProps {
  slides?: AdSlide[];
  context?: 'auto' | 'parts' | 'garages';
  horizontalPadding?: number;
  outerPadding?: number;
}

export function AdCarousel({
  slides,
  context = 'auto',
  horizontalPadding = 16,
  outerPadding = 0,
}: AdCarouselProps) {
  const orderedSlides = useMemo(() => {
    if (slides) return slides;
    if (context === 'parts') {
      return [DEFAULT_ADS[3], DEFAULT_ADS[0], DEFAULT_ADS[2], DEFAULT_ADS[1]];
    }
    if (context === 'garages') {
      return [DEFAULT_ADS[2], DEFAULT_ADS[3], DEFAULT_ADS[0], DEFAULT_ADS[1]];
    }
    return DEFAULT_ADS;
  }, [slides, context]);
  const { lang } = useLanguage();
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const indexRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cardWidth = useMemo(
    () => Math.max(260, Dimensions.get('window').width - (horizontalPadding + outerPadding) * 2),
    [horizontalPadding, outerPadding],
  );

  const loopedSlides = useMemo(
    () => (orderedSlides.length > 1 ? [...orderedSlides, orderedSlides[0]] : orderedSlides),
    [orderedSlides],
  );

  useEffect(() => {
    if (orderedSlides.length <= 1) return;
    const timer = setInterval(() => {
      const next = indexRef.current + 1;
      indexRef.current = next;
      scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
      if (next >= orderedSlides.length) {
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => {
          indexRef.current = 0;
          scrollRef.current?.scrollTo({ x: 0, animated: false });
        }, 480);
      }
    }, 4200);
    return () => {
      clearInterval(timer);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [orderedSlides.length, cardWidth]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / cardWidth);
    if (orderedSlides.length > 1 && idx >= orderedSlides.length) {
      indexRef.current = 0;
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    } else if (idx >= 0 && idx < orderedSlides.length) {
      indexRef.current = idx;
    }
  };

  const handlePressSlide = (slide: AdSlide) => {
    if (slide.target.screen === 'SearchResults') {
      navigation.navigate('SearchResults', slide.target.params ?? { filters: {} });
    } else if (slide.target.screen === 'SparePartsHome') {
      navigation.navigate('SparePartsHome');
    } else if (slide.target.screen === 'Garages') {
      navigation.navigate('Garages');
    } else if (slide.target.screen === 'MainTabs') {
      navigation.navigate('MainTabs', slide.target.params);
    } else if (slide.target.screen === 'SparePartSell') {
      navigation.navigate('SparePartSell');
    }
  };

  return (
    <View style={[styles.wrap, { paddingHorizontal: horizontalPadding }]}>
      <View style={[styles.viewport, { width: cardWidth }]}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}
          decelerationRate="fast"
          snapToInterval={cardWidth}
        >
          {loopedSlides.map((slide, idx) => (
            <TouchableOpacity
              key={`${slide.id}-${idx}`}
              activeOpacity={0.92}
              style={[styles.slide, { width: cardWidth }]}
              onPress={() => handlePressSlide(slide)}
            >
              <SafeImage uri={slide.imageUri} style={styles.image} resizeMode="cover" />
              <View style={styles.scrim} />
              <View style={styles.glow} />
              <View style={styles.content}>
                <View style={styles.pill}>
                  <Text style={styles.pillText}>
                    {lang === 'fr' ? slide.badgeFr : slide.badgeEn}
                  </Text>
                </View>
                <Text style={styles.title} numberOfLines={1}>
                  {lang === 'fr' ? slide.titleFr : slide.titleEn}
                </Text>
                <Text style={styles.subtitle} numberOfLines={2}>
                  {lang === 'fr' ? slide.subtitleFr : slide.subtitleEn}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  wrap: {
    paddingTop: 10,
  },
  viewport: {
    borderRadius: 18,
    overflow: 'hidden' as const,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  slide: {
    height: 158,
    position: 'relative' as const,
    justifyContent: 'flex-end' as const,
  },
  image: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%' as const,
    height: '100%' as const,
  },
  scrim: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 13, 22, 0.56)',
  },
  glow: {
    position: 'absolute' as const,
    top: -40,
    right: -40,
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: 'rgba(249, 115, 22, 0.25)',
  },
  content: {
    padding: 16,
    paddingBottom: 22,
    gap: 5,
  },
  pill: {
    alignSelf: 'flex-start' as const,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  pillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700' as const,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900' as const,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12.5,
    fontWeight: '500' as const,
    lineHeight: 17,
  },
});
