import {Platform} from 'react-native';
import Config from 'react-native-config';

const PRODUCTION_API_URL = 'https://app-gestion-stock-hqge.onrender.com/api';
export const DEFAULT_APP_NAME = 'Gestion Stock';

const getInitialApiUrl = (): string => {
  // 1. Si l'application tourne en mode Release (APK installé), forcer l'URL de production
  if (!__DEV__) {
    return PRODUCTION_API_URL;
  }

  // 2. Variable d'environnement si définie
  if (typeof process !== 'undefined' && process.env?.API_BASE_URL) {
    return process.env.API_BASE_URL;
  }
  if (Config && typeof Config === 'object' && Config.API_BASE_URL) {
    return Config.API_BASE_URL;
  }
  if (Platform.OS === 'web' || typeof window !== 'undefined') {
    return 'http://127.0.0.1:8000/api';
  }
  // Sur mobile Android physique en mode développement :
  return PRODUCTION_API_URL;
};

/**
 * Point d'entrée unique pour toute constante de configuration.
 * Ne jamais importer react-native-config ailleurs dans le code :
 * tout passe par ce fichier pour rester facile à auditer.
 */
export const appConfig = {
  /** URL par défaut si l'app n'a pas encore été configurée (voir SetupScreen) */
  defaultApiBaseUrl: getInitialApiUrl(),
  defaultAppName:
    (Config && typeof Config === 'object' && Config.DEFAULT_APP_NAME) || DEFAULT_APP_NAME,

  /**
   * Mode "build dédié" : si true, l'écran Setup (choix URL API / branding)
   * est sauté et on utilise directement FIXED_BRANDING (à définir par
   * société lors de la livraison d'un build spécifique).
   */
  isFixedDeployment: false,

  /** Durée avant expiration de session locale (verrouillage auto), en minutes */
  autoLockAfterMinutes: 5,

  /** Nombre de tentatives de code PIN avant blocage temporaire */
  maxPinAttempts: 5,

  requestTimeoutMs: 15000,
};

export type AppConfig = typeof appConfig;
