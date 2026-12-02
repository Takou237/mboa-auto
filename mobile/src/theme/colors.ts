export interface ThemePalette {
  bg: string;
  surface: string;
  card: string;
  cardElevated: string;
  inputBg: string;
  border: string;
  orange: string;
  orangeHover: string;
  orangeSoft: string;
  heading: string;
  text: string;
  textSecondary: string;
  muted: string;
  emerald: string;
  emeraldSoft: string;
  amber: string;
  amberSoft: string;
  red: string;
  redSoft: string;
  purple: string;
  purpleSoft: string;
  white: string;
  black: string;
}

export const DARK_COLORS: ThemePalette = {
  bg: '#121316',
  surface: '#141519',
  card: '#1C1D22',
  cardElevated: '#23252C',
  inputBg: '#141519',
  border: '#2B2D35',
  orange: '#FA3C00',
  orangeHover: '#D93400',
  orangeSoft: 'rgba(250, 60, 0, 0.14)',
  heading: '#FFFFFF',
  text: '#F3F4F6',
  textSecondary: '#D1D5DB',
  muted: '#9CA3AF',
  emerald: '#10B981',
  emeraldSoft: 'rgba(16, 185, 129, 0.16)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.16)',
  red: '#EF4444',
  redSoft: 'rgba(239, 68, 68, 0.16)',
  purple: '#8B5CF6',
  purpleSoft: 'rgba(139, 92, 246, 0.16)',
  white: '#FFFFFF',
  black: '#000000',
};

export const LIGHT_COLORS: ThemePalette = {
  bg: '#F4F5F7',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  cardElevated: '#F9FAFB',
  inputBg: '#F3F4F6',
  border: '#E2E5EB',
  orange: '#FA3C00',
  orangeHover: '#D93400',
  orangeSoft: 'rgba(250, 60, 0, 0.10)',
  heading: '#111827',
  text: '#1F2937',
  textSecondary: '#4B5563',
  muted: '#6B7280',
  emerald: '#059669',
  emeraldSoft: 'rgba(5, 150, 105, 0.12)',
  amber: '#D97706',
  amberSoft: 'rgba(217, 119, 6, 0.12)',
  red: '#DC2626',
  redSoft: 'rgba(220, 38, 38, 0.12)',
  purple: '#7C3AED',
  purpleSoft: 'rgba(124, 58, 237, 0.12)',
  white: '#FFFFFF',
  black: '#000000',
};

// Default fallback export for static helpers outside React trees
export const COLORS = DARK_COLORS;
