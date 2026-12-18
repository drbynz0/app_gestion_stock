import {useTheme} from 'react-native-paper';
import type {NativeStackNavigationOptions} from '@react-navigation/native-stack';
import {useReducedMotion} from '@hooks/useReducedMotion';

/**
 * Options communes à tous les Stack.Navigator afin d'éviter tout espace blanc
 * en bas d'écran et garantir un fond cohérent avec le thème actif.
 */
export function useStackScreenOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  return {
    headerShown: false,
    animation: reduceMotion ? 'none' : 'fade_from_bottom',
    animationDuration: reduceMotion ? 0 : 220,
    contentStyle: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  };
}
