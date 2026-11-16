import type { BrandTheme } from '../types';

/**
 * Tokens de design da marca demo: escuro premium com acento dourado.
 * Contrastes conferidos para o nível AA (texto normal >= 4.5:1).
 */
export const theme: BrandTheme = {
  defaultMode: 'dark',
  followSystem: true,

  dark: {
    primary: '#D4A24C',
    onPrimary: '#16120A',
    secondary: '#8C6B2F',
    background: '#0E0E10',
    surface: '#18181C',
    surfaceAlt: '#232329',
    border: '#34343C',
    text: '#F5F2EA',
    textMuted: '#A8A6A0',
    success: '#4CC38A',
    error: '#F2685F',
    warning: '#E8B34B',
    onStatus: '#0E0E10',
    overlay: 'rgba(0,0,0,0.6)',
  },

  light: {
    primary: '#8A6116',
    onPrimary: '#FFFFFF',
    secondary: '#B88A3A',
    background: '#FAF8F4',
    surface: '#FFFFFF',
    surfaceAlt: '#F0ECE4',
    border: '#DDD6C8',
    text: '#17171A',
    textMuted: '#5E5B55',
    success: '#1B7A4C',
    error: '#B3261E',
    warning: '#8A5A00',
    onStatus: '#FFFFFF',
    overlay: 'rgba(0,0,0,0.45)',
  },

  tokens: {
    radius: { sm: 8, md: 14, lg: 22, full: 999 },
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
    fonts: {
      heading: 'BebasNeue_400Regular',
      body: 'Inter_400Regular',
      bodyMedium: 'Inter_500Medium',
      bodyBold: 'Inter_700Bold',
    },
    fontSize: { xs: 12, sm: 14, md: 16, lg: 18, xl: 24, xxl: 32, display: 44 },
    headingLetterSpacing: 1,
    headingUppercase: true,
  },
};
