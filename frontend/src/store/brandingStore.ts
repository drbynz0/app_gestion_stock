import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BrandingConfig, DEFAULT_BRANDING} from '@app-types/branding';

interface BrandingState {
  branding: BrandingConfig;
  isConfigured: boolean;
  setBranding: (branding: Partial<BrandingConfig>) => void;
  markConfigured: () => void;
  resetBranding: () => void;
  resetCompanyBranding: () => void;
}

/**
 * Config société (nom, logo, couleurs, URL API) — persistée localement.
 * C'est ce qui permet à la même codebase de servir plusieurs sociétés :
 * chaque installation pointe vers son propre backend et son propre style.
 */
export const useBrandingStore = create<BrandingState>()(
  persist(
    set => ({
      branding: DEFAULT_BRANDING,
      isConfigured: false,
      setBranding: partial =>
        set(state => ({branding: {...state.branding, ...partial}})),
      markConfigured: () => set({isConfigured: true}),
      resetBranding: () => set({branding: DEFAULT_BRANDING, isConfigured: false}),
      resetCompanyBranding: () =>
        set(state => ({
          branding: {
            ...state.branding,
            appName: DEFAULT_BRANDING.appName,
            companyName: '',
            logoUri: null,
            primaryColor: DEFAULT_BRANDING.primaryColor,
            secondaryColor: DEFAULT_BRANDING.secondaryColor,
            currency: DEFAULT_BRANDING.currency,
            accessCode: null,
          },
          isConfigured: true,
        })),
    }),
    {
      name: 'branding-storage',
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<BrandingState> | undefined;
        return {
          ...currentState,
          ...persisted,
          branding: {...currentState.branding, ...persisted?.branding},
        };
      },
    },
  ),
);
