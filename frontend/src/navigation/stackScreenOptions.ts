import {useTheme} from 'react-native-paper';
import type {NativeStackNavigationOptions} from '@react-navigation/native-stack';

/**
 * Options communes à tous les Stack.Navigator afin d'éviter tout espace blanc
 * en bas d'écran et garantir un fond cohérent avec le thème actif.
 */
export function useStackScreenOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  return {
    headerShown: false,
    animation: 'none',
    contentStyle: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  };
}
