import {useMemo} from 'react';
import {useWindowDimensions} from 'react-native';

/**
 * Responsive layout helpers shared by the React Native screens.
 * Breakpoints follow the available window width (not device identity), so
 * split-screen and rotation on Android are handled as well.
 */
export const RESPONSIVE_BREAKPOINTS = {
  compact: 360,
  tablet: 768,
  wide: 1024,
} as const;

export type ResponsiveSize = 'compact' | 'phone' | 'tablet' | 'wide';

export function useResponsive() {
  const {width, height, fontScale} = useWindowDimensions();

  return useMemo(() => {
    const size: ResponsiveSize = width < RESPONSIVE_BREAKPOINTS.compact
      ? 'compact'
      : width >= RESPONSIVE_BREAKPOINTS.wide
        ? 'wide'
        : width >= RESPONSIVE_BREAKPOINTS.tablet
          ? 'tablet'
          : 'phone';
    const isTablet = width >= RESPONSIVE_BREAKPOINTS.tablet;

    return {
      width,
      height,
      fontScale,
      size,
      isTablet,
      isLandscape: width > height,
      columns: width >= RESPONSIVE_BREAKPOINTS.wide ? 4 : isTablet ? 3 : 2,
      horizontalPadding: Math.min(Math.max(width * 0.045, 12), 32),
    };
  }, [width, height, fontScale]);
}

/** Select a value for compact phones, phones, tablets, or wide layouts. */
export function responsiveValue<T>(values: {
  compact?: T;
  phone: T;
  tablet?: T;
  wide?: T;
}, width: number): T {
  if (width >= RESPONSIVE_BREAKPOINTS.wide) return values.wide ?? values.tablet ?? values.phone;
  if (width >= RESPONSIVE_BREAKPOINTS.tablet) return values.tablet ?? values.phone;
  if (width < RESPONSIVE_BREAKPOINTS.compact) return values.compact ?? values.phone;
  return values.phone;
}
