import {Platform, Vibration} from 'react-native';

/**
 * Utilitaire universel de retour haptique (vibration subtile)
 * Compatible Web (navigator.vibrate) et Mobile (React Native Vibration).
 */
class HapticsService {
  private hasWebVibration = typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator;

  /**
   * Retour léger pour les clics de boutons, tabs et interactions douces (~10ms)
   */
  impactLight() {
    try {
      if (Platform.OS === 'web') {
        if (this.hasWebVibration) {
          navigator.vibrate(10);
        }
      } else {
        Vibration.vibrate(10);
      }
    } catch {
      // Ignore si non supporté ou bloqué par le navigateur
    }
  }

  /**
   * Retour moyen pour les ouvertures de modales ou activations d'actions (~25ms)
   */
  impactMedium() {
    try {
      if (Platform.OS === 'web') {
        if (this.hasWebVibration) {
          navigator.vibrate(25);
        }
      } else {
        Vibration.vibrate(25);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Retour succès : double vibration courte pour scan réussi, inventaire validé, commande passée
   */
  notificationSuccess() {
    try {
      if (Platform.OS === 'web') {
        if (this.hasWebVibration) {
          navigator.vibrate([15, 40, 25]);
        }
      } else {
        Vibration.vibrate([0, 15, 40, 25]);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Retour alerte / avertissement (ex: stock faible, confirmation suppression)
   */
  notificationWarning() {
    try {
      if (Platform.OS === 'web') {
        if (this.hasWebVibration) {
          navigator.vibrate([30, 50, 30]);
        }
      } else {
        Vibration.vibrate([0, 30, 50, 30]);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Retour erreur : vibration plus marquée (ex: code PIN faux, erreur réseau)
   */
  notificationError() {
    try {
      if (Platform.OS === 'web') {
        if (this.hasWebVibration) {
          navigator.vibrate([40, 60, 40, 60, 50]);
        }
      } else {
        Vibration.vibrate([0, 40, 60, 40, 60, 50]);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Retour spécial pour le scan de code-barres réussi
   */
  scanSuccess() {
    this.notificationSuccess();
  }
}

export const haptics = new HapticsService();
