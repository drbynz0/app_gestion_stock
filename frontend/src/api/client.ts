import axios, {AxiosError, AxiosInstance} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {appConfig} from '@config/appConfig';
import {secureStorage} from '@utils/secureStorage';
import {useBrandingStore} from '@store/brandingStore';
import {useAuthStore} from '@store/authStore';
import {useNetworkStore} from '@store/networkStore';
import Toast from 'react-native-toast-message';

/**
 * Instance axios unique de l'application.
 * - baseURL issue de la configuration d'environnement du build.
 * - Ajoute automatiquement le header d'authentification (Token DRF).
 * - Sur 401, force une déconnexion propre (token expiré/révoqué).
 */
export const apiClient: AxiosInstance = axios.create({
  timeout: appConfig.requestTimeoutMs,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async config => {
  const customUrl = await AsyncStorage.getItem('@app_custom_api_url');
  const baseUrl = customUrl || appConfig.defaultApiBaseUrl;
  config.baseURL = baseUrl.replace(/\/+$/, ''); // retire un éventuel slash final en trop

  const token = await secureStorage.getToken();
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }

  // Ne pas forcer Content-Type sur les requêtes multipart (upload images produits)
  if (!(config.data instanceof FormData) && !config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

apiClient.interceptors.response.use(
  response => {
    if (useNetworkStore.getState().isOffline) {
      useNetworkStore.getState().setOffline(false);
    }
    return response;
  },
  async (error: AxiosError) => {
    if (!error.response) {
      useNetworkStore.getState().setOffline(true);
    } else if (useNetworkStore.getState().isOffline) {
      useNetworkStore.getState().setOffline(false);
    }
    if (error.response?.status === 401) {
      if (useAuthStore.getState().isAuthenticated) {
        Toast.show({
          type: 'error',
          text1: 'Session expirée',
          text2: 'Veuillez vous reconnecter pour continuer.',
          visibilityTime: 4500,
        });
        await useAuthStore.getState().logout();
      }
    }
    if (error.response?.status === 403) {
      Toast.show({
        type: 'error',
        text1: 'Action non autorisée',
        text2: 'Votre compte ne possède pas la permission nécessaire pour cette action.',
        visibilityTime: 4500,
      });
    }
    return Promise.reject(error);
  },
);

/** Extrait un message d'erreur lisible depuis une réponse DRF, quel que soit son format.
 * Filtre les erreurs techniques et retourne uniquement des messages user-friendly en français. */
export function extractErrorMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    // Messages génériques selon le code HTTP
    if (!error.response) return 'Connexion impossible. Vérifiez votre réseau.';
    if (status === 400) {
      const data = error.response?.data;
      if (!data) return 'Données invalides. Vérifiez le formulaire.';
      if (typeof data === 'string' && !data.includes('<!DOCTYPE') && !data.includes('Traceback')) return data;
      if (data.detail && !String(data.detail).includes('Traceback')) return String(data.detail);
      if (data.error) return String(data.error);
      const firstKey = Object.keys(data)[0];
      if (firstKey) {
        const value = (data as Record<string, unknown>)[firstKey];
        const msg = Array.isArray(value) ? String(value[0]) : String(value);
        if (!msg.includes('Traceback') && !msg.includes('<!DOCTYPE')) return msg;
      }
      return 'Données invalides. Vérifiez le formulaire.';
    }
    if (status === 401) return 'Session expirée. Veuillez vous reconnecter.';
    if (status === 403) return 'Vous n\'avez pas les droits nécessaires pour cette action.';
    if (status === 404) return 'Élément introuvable.';
    if (status === 409) return 'Un conflit existe avec les données actuelles.';
    if (status && status >= 500) return 'Erreur du serveur. Réessayez dans quelques instants.';
  }
  return fallback;
}
