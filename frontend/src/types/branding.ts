import {appConfig} from '@config/appConfig';

/**
 * Configuration "white-label" : chaque société/propriétaire qui déploie
 * l'application configure son propre backend (API_BASE_URL) et son
 * identité visuelle. Ces valeurs sont saisies une seule fois lors du
 * premier lancement (écran Setup) puis stockées de façon persistante
 * sur l'appareil (voir src/store/brandingStore.ts).
 *
 * Pour un déploiement figé "en dur" par société (build dédié par client),
 * il suffit de pré-remplir DEFAULT_BRANDING ci-dessous avec les valeurs du
 * client et de sauter l'écran Setup (voir src/config/appConfig.ts).
 */
export interface BrandingConfig {
  appName: string;
  companyName: string;
  apiBaseUrl: string;
  logoUri?: string | null;
  primaryColor: string;
  secondaryColor: string;
  currency: 'MAD' | 'EUR' | 'USD' | 'XOF' | 'XAF' | 'GBP';
  /** Code d'accès optionnel demandé avant même l'écran de login (verrou d'entreprise) */
  accessCode?: string | null;
}

export const DEFAULT_BRANDING: BrandingConfig = {
  appName: appConfig.defaultAppName,
  companyName: '',
  apiBaseUrl: '',
  logoUri: null,
  primaryColor: '#1E3A8A',
  secondaryColor: '#F59E0B',
  currency: 'MAD',
  accessCode: null,
};

