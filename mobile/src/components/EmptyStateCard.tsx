import React, { type ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

interface EmptyStateCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaIcon?: ReactNode;
  onCtaPress?: () => void;
}

/**
 * Consistent empty state card with icon badge, message, and optional CTA button.
 */
export function EmptyStateCard({
  icon,
  title,
  description,
  ctaLabel,
  ctaIcon,
  onCtaPress,
}: EmptyStateCardProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconBox}>{icon}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{description}</Text>
      {!!ctaLabel && !!onCtaPress && (
        <TouchableOpacity style={styles.ctaBtn} onPress={onCtaPress}>
          {ctaIcon}
          <Text style={styles.ctaBtnText}>{ctaLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  emptyCard: {
    marginTop: 24,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center' as const,
    gap: 10,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 4,
  },
  emptyTitle: {
    color: COLORS.heading,
    fontSize: 17,
    fontWeight: '800' as const,
    textAlign: 'center' as const,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center' as const,
    lineHeight: 19,
  },
  ctaBtn: {
    marginTop: 8,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700' as const,
  },
});
