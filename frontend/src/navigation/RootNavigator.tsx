import React, {useEffect} from 'react';
import {DarkTheme, DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useTheme} from 'react-native-paper';
import {RootStackParamList} from '@app-types/navigation';
import {useAuthStore} from '@store/authStore';
import {useBrandingStore} from '@store/brandingStore';
import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {appConfig} from '@config/appConfig';
import {SplashScreen} from '@screens/Auth/SplashScreen';
import {SetupScreen} from '@screens/Auth/SetupScreen';
import {AuthNavigator} from './AuthNavigator';
import {MainNavigator} from './MainNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Orchestre les 3 grandes phases de l'app :
 * 1. Setup   -> première installation : URL API + identité société (sauté si isFixedDeployment)
 * 2. Auth    -> écran de connexion (+ mot de passe oublié)
 * 3. Main    -> application (drawer avec tous les modules métier)
 */
export function RootNavigator() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const isBootstrapping = useAuthStore(s => s.isBootstrapping);
  const bootstrap = useAuthStore(s => s.bootstrap);
  const isConfigured = useBrandingStore(s => s.isConfigured);
  const setBranding = useBrandingStore(s => s.setBranding);
  const paperTheme = useTheme();
  const baseNavTheme = paperTheme.dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseNavTheme,
    colors: {
      ...baseNavTheme.colors,
      primary: paperTheme.colors.primary,
      background: paperTheme.colors.background,
      card: paperTheme.colors.surface,
      text: paperTheme.colors.onSurface,
      border: paperTheme.colors.outline,
    },
  };

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // La devise est un paramètre serveur de l'entreprise : on la synchronise à
  // chaque ouverture de session, y compris pour les vendeurs qui ne peuvent
  // pas modifier les paramètres.
  useEffect(() => {
    if (!isAuthenticated) return;
    apiClient
      .get<{name: string; currency: string; logo_uri: string; primary_color: string}>(ENDPOINTS.companySettings)
      .then(({data}) => setBranding({
        companyName: data.name,
        currency: data.currency as any,
        logoUri: data.logo_uri || null,
        primaryColor: data.primary_color,
      }))
      .catch(() => undefined);
  }, [isAuthenticated, setBranding]);

  const needsSetup = !appConfig.isFixedDeployment && !isConfigured;

  if (isBootstrapping) {
    return <SplashScreen label="Vérification de la session..." />;
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        id={undefined}
        screenOptions={{
          headerShown: false,
          animation: 'none',
          contentStyle: {flex: 1, backgroundColor: paperTheme.colors.background},
        }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : (
          <Stack.Screen name="Main" component={MainNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );

}
