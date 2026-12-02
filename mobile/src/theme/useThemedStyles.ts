import { useMemo } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from './colors';

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/**
 * Memoizes a StyleSheet generated from the active ThemePalette.
 */
export function useThemedStyles<T extends NamedStyles<T>>(
  factory: (colors: ThemePalette) => T,
): T {
  const { colors } = useTheme();
  return useMemo(() => StyleSheet.create(factory(colors)), [colors, factory]);
}
