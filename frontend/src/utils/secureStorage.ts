import {Platform} from 'react-native';
import * as Keychain from 'react-native-keychain';

/**
 * Stockage sécurisé du token d'authentification et du code PIN d'accès rapide.
 * Sur mobile (iOS/Android) : utilise Keychain/Keystore matériel chiffré.
 * Sur Web (navigateur) : utilise localStorage comme fallback pour permettre les tests.
 */
const SERVICE_TOKEN = 'app_gestion_stock.auth_token';
const SERVICE_PIN = 'app_gestion_stock.access_pin';

export const secureStorage = {
  // ---------- Gestion du Token d'authentification ----------
  async saveToken(token: string): Promise<void> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.setGenericPassword)) {
      try {
        window.localStorage.setItem(SERVICE_TOKEN, token);
      } catch (e) {
        console.warn('localStorage saveToken error:', e);
      }
      return;
    }
    try {
      await Keychain.setGenericPassword('auth_token', token, {
        service: SERVICE_TOKEN,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(SERVICE_TOKEN, token);
      }
    }
  },

  async getToken(): Promise<string | null> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.getGenericPassword)) {
      try {
        return window.localStorage.getItem(SERVICE_TOKEN);
      } catch (e) {
        return null;
      }
    }
    try {
      const credentials = await Keychain.getGenericPassword({service: SERVICE_TOKEN});
      return credentials ? credentials.password : null;
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(SERVICE_TOKEN);
      }
      return null;
    }
  },

  async clearToken(): Promise<void> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.resetGenericPassword)) {
      try {
        window.localStorage.removeItem(SERVICE_TOKEN);
      } catch (e) {
        console.warn('localStorage clearToken error:', e);
      }
      return;
    }
    try {
      await Keychain.resetGenericPassword({service: SERVICE_TOKEN});
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(SERVICE_TOKEN);
      }
    }
  },

  // ---------- Gestion du Code PIN 4 chiffres (Stockage local sécurisé) ----------
  async savePin(pin: string): Promise<void> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.setGenericPassword)) {
      try {
        window.localStorage.setItem(SERVICE_PIN, pin);
      } catch (e) {
        console.warn('localStorage savePin error:', e);
      }
      return;
    }
    try {
      await Keychain.setGenericPassword('access_pin', pin, {
        service: SERVICE_PIN,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(SERVICE_PIN, pin);
      }
    }
  },

  async getPin(): Promise<string | null> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.getGenericPassword)) {
      try {
        return window.localStorage.getItem(SERVICE_PIN);
      } catch (e) {
        return null;
      }
    }
    try {
      const credentials = await Keychain.getGenericPassword({service: SERVICE_PIN});
      return credentials ? credentials.password : null;
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(SERVICE_PIN);
      }
      return null;
    }
  },

  async clearPin(): Promise<void> {
    if (Platform.OS === 'web' || (typeof window !== 'undefined' && window.localStorage && !Keychain?.resetGenericPassword)) {
      try {
        window.localStorage.removeItem(SERVICE_PIN);
      } catch (e) {
        console.warn('localStorage clearPin error:', e);
      }
      return;
    }
    try {
      await Keychain.resetGenericPassword({service: SERVICE_PIN});
    } catch (e) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(SERVICE_PIN);
      }
    }
  },

  async hasPin(): Promise<boolean> {
    const pin = await this.getPin();
    return !!pin && pin.length === 4;
  },
};
