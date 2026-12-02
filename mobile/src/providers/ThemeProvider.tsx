import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import { storageService } from '../services/storage';
import { DARK_COLORS, LIGHT_COLORS, type ThemePalette } from '../theme/colors';
import type { ResolvedTheme, ThemeMode } from '../types';

interface ThemeContextValue {
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  colors: ThemePalette;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Resolves the effective dark/light palette from the user's preference and the device scheme.
 */
export function resolveTheme(
  mode: ThemeMode,
  systemScheme: 'light' | 'dark' | null | undefined,
): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  return systemScheme === 'light' ? 'light' : 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    storageService
      .getThemeMode()
      .then((saved) => {
        if (saved) {
          setThemeModeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback(async (next: ThemeMode) => {
    setThemeModeState(next);
    await storageService.setThemeMode(next);
  }, []);

  const resolvedTheme = useMemo(
    () => resolveTheme(themeMode, systemScheme),
    [themeMode, systemScheme],
  );
  const isDark = resolvedTheme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({
      themeMode,
      resolvedTheme,
      isDark,
      colors,
      setThemeMode,
    }),
    [themeMode, resolvedTheme, isDark, colors, setThemeMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
