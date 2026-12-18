import { MD3DarkTheme, MD3LightTheme, configureFonts, useTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { BrandingConfig, DEFAULT_BRANDING } from '@app-types/branding';

const fontConfig = {
  fontFamily: 'System',
};

/**
 * Thème ultra-moderne B2B inspiré des interfaces financières et SaaS de pointe.
 * Palette Obsidian Dark / Neon Emerald & Electric Cyan, avec cartes glassmorphism et contrastes éclatants.
 */
export const buildAppTheme = (
  branding: BrandingConfig = DEFAULT_BRANDING,
  darkMode = true,
): MD3Theme => ({
  ...(darkMode ? MD3DarkTheme : MD3LightTheme),
  fonts: configureFonts({ config: fontConfig }),
  roundness: 16,
  colors: {
    ...(darkMode ? MD3DarkTheme.colors : MD3LightTheme.colors),
    primary: '#54ACBF',
    onPrimary: '#051A11',
    primaryContainer: darkMode ? 'rgba(0, 229, 153, 0.14)' : '#ECFDF5',
    onPrimaryContainer: darkMode ? '#54ACBF' : '#047857',
    secondary: darkMode ? '#00D2FF' : (branding.secondaryColor || '#0284C7'),
    onSecondary: '#031926',
    secondaryContainer: darkMode ? 'rgba(0, 210, 255, 0.12)' : '#F0F9FF',
    onSecondaryContainer: darkMode ? '#00D2FF' : '#0369A1',
    background: darkMode ? '#0B1425' : '#F8FAFC',
    onBackground: darkMode ? '#1f3952e0' : '#FFFFFFe0',
    surface: darkMode ? '#1b2c41ff' : '#FFFFFF',
    surfaceVariant: darkMode ? '#18202F' : '#F1F5F9',
    onSurface: darkMode ? '#FFFFFF' : '#0F172A',
    onSurfaceVariant: darkMode ? '#94A3B8' : '#64748B',
    outline: darkMode ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
    outlineVariant: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
    error: '#FF4757',
    onError: '#FFFFFF',
    errorContainer: darkMode ? 'rgba(255, 71, 87, 0.14)' : '#FEF2F2',
    onErrorContainer: darkMode ? '#FF4757' : '#991B1B',
  },
});

/** Couleurs sémantiques pour les états de commande */
export const statusColors = {
  pending: '#FFA502',
  processing: '#00D2FF',
  toPay: '#FF7F50',
  completed: '#6fc6e0',
  cancelled: '#FF4757',
  paid: '#6fc6e0',
  unpaid: '#FF4757',
};

/** Badges d'état de stock néon */
export const stockStatusColors = {
  inStock: {
    text: '#6fc6e0',
    bg: '#6fc6e01f',
    border: '#6fc6e040',
    dot: '#6fc6e0',
    label: 'En stock',
  },
  lowStock: {
    text: '#FFA502',
    bg: 'rgba(255, 165, 2, 0.12)',
    border: 'rgba(255, 165, 2, 0.25)',
    dot: '#FFA502',
    label: 'Stock faible',
  },
  outOfStock: {
    text: '#FF4757',
    bg: 'rgba(255, 71, 87, 0.12)',
    border: 'rgba(255, 71, 87, 0.25)',
    dot: '#FF4757',
    label: 'En rupture',
  },
  overstock: {
    text: '#00D2FF',
    bg: 'rgba(0, 210, 255, 0.12)',
    border: 'rgba(0, 210, 255, 0.25)',
    dot: '#00D2FF',
    label: 'Surstock',
  },
};

/** Mouvements de stock avec icônes et reflets */
export const movementColors = {
  RECEIPT: {
    text: '#6fc6e0',
    bg: '#6fc6e01f',
    icon: 'arrow-down-bold',
    label: 'Entrée (Réception)',
  },
  ISSUE: {
    text: '#FF4757',
    bg: 'rgba(255, 71, 87, 0.12)',
    icon: 'arrow-up-bold',
    label: 'Sortie',
  },
  TRANSFER: {
    text: '#00D2FF',
    bg: 'rgba(0, 210, 255, 0.12)',
    icon: 'swap-horizontal',
    label: 'Transfert',
  },
  ADJUSTMENT: {
    text: '#FFA502',
    bg: 'rgba(255, 165, 2, 0.12)',
    icon: 'tune-vertical',
    label: 'Ajustement',
  },
  INVENTORY: {
    text: '#A55EEA',
    bg: 'rgba(165, 94, 234, 0.14)',
    icon: 'clipboard-check-outline',
    label: 'Inventaire',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  xxl: 50,
};

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const semanticColors = {
  success: '#6fc6e0',
  warning: '#FFA502',
  info: '#00D2FF',
  danger: '#FF4757',
  purple: '#A55EEA',
};

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 8,
  },
  glowGreen: {
    shadowColor: '#6fc6e0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
};

/**
 * Hook retournant les couleurs dynamiques de l'application dérivées du thème actif.
 * Utiliser ce hook à la place des couleurs codées en dur (#6fc6e0, #00D2FF, etc.)
 * pour que la couleur d'accentuation principale soit bien prise en charge.
 */
export function useDynamicColors() {
  const theme = useTheme();
  const primary = theme.colors.primary;
  const secondary = theme.colors.secondary;
  // Génère des variantes rgba dynamiquement depuis les couleurs primaires
  const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };
  const isHex = (c: string) => /^#[0-9A-Fa-f]{6}$/.test(c);
  const primaryBg = isHex(primary) ? hexToRgba(primary, 0.12) : 'rgba(0,229,153,0.12)';
  const primaryBorder = isHex(primary) ? hexToRgba(primary, 0.25) : 'rgba(0,229,153,0.25)';
  const primaryBgStrong = isHex(primary) ? hexToRgba(primary, 0.15) : 'rgba(0,229,153,0.15)';
  const secondaryBg = isHex(secondary) ? hexToRgba(secondary, 0.12) : 'rgba(0,210,255,0.12)';
  const secondaryBorder = isHex(secondary) ? hexToRgba(secondary, 0.25) : 'rgba(0,210,255,0.25)';
  return {
    primary,
    secondary,
    primaryBg,
    primaryBorder,
    primaryBgStrong,
    secondaryBg,
    secondaryBorder,
    onPrimary: theme.colors.onPrimary,
    danger: '#FF4757',
    warning: '#FFA502',
    dangerBg: 'rgba(255,71,87,0.12)',
    warningBg: 'rgba(255,165,2,0.12)',
    purple: '#A55EEA',
    purpleBg: 'rgba(165,94,234,0.12)',
  };
}
