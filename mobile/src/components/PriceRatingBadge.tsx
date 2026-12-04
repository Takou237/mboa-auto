import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getPriceRatingInfo } from '../lib/format';
import { useTheme } from '../providers/ThemeProvider';
import type { Lang } from '../types';

interface PriceRatingBadgeProps {
  rating: string;
  lang: Lang;
  size?: 'sm' | 'md';
}

/**
 * Displays the mobile.de-inspired 5-bar price rating indicator alongside its localized label.
 */
export function PriceRatingBadge({ rating, lang, size = 'sm' }: PriceRatingBadgeProps) {
  const { colors } = useTheme();
  const info = getPriceRatingInfo(rating, lang, colors);
  const isMd = size === 'md';

  return (
    <View style={[styles.pill, isMd && styles.pillMd, { backgroundColor: info.bg }]}>
      <View style={styles.bars}>
        {[1, 2, 3, 4, 5].map((idx) => (
          <View
            key={idx}
            style={[
              styles.bar,
              isMd && styles.barMd,
              { backgroundColor: idx <= info.bars ? info.color : colors.border },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, isMd && styles.labelMd, { color: info.color }]}>
        {info.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pillMd: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  bars: {
    flexDirection: 'row',
    gap: 2,
  },
  bar: {
    width: 5,
    height: 10,
    borderRadius: 2,
  },
  barMd: {
    width: 6,
    height: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
  labelMd: {
    fontSize: 12,
  },
});
