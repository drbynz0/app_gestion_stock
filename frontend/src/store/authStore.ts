import {create} from 'zustand';
import {apiClient, extractErrorMessage} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {secureStorage} from '@utils/secureStorage';
import {User} from '@app-types/models';

interface TwoFactorPending {
  userId: number;
  target: string;
  devCode?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isSubmitting: boolean;
  error: string | null;
  twoFactorPending: TwoFactorPending | null;

  bootstrap: () => Promise<void>;
  login: (username: string, password: string) => Promise<{success: boolean; requires2FA?: boolean}>;
  verify2FA: (code: string) => Promise<boolean>;
  cancel2FA: () => void;
  registerCompany: (data: any) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isBootstrapping: true,
  isSubmitting: false,
  error: null,
  twoFactorPending: null,

  bootstrap: async () => {
    const token = await secureStorage.getToken();
    if (!token) {
      set({isBootstrapping: false, isAuthenticated: false});
      return;
    }
    try {
      const {data} = await apiClient.get<User>(ENDPOINTS.profile);
      set({user: data, isAuthenticated: true, isBootstrapping: false});
    } catch {
      await secureStorage.clearToken();
      set({user: null, isAuthenticated: false, isBootstrapping: false});
    }
  },

  refreshProfile: async () => {
    try {
      const {data} = await apiClient.get<User>(ENDPOINTS.profile);
      set({user: data});
    } catch {
      // Ignorer
    }
  },

  login: async (username, password) => {
    set({isSubmitting: true, error: null, twoFactorPending: null});
    try {
      const normalizedUsername = username.trim().toLowerCase();
      const {data} = await apiClient.post<any>(ENDPOINTS.loginApp, {
        username: normalizedUsername,
        password,
      });

      if (data.two_factor_required) {
        set({
          isSubmitting: false,
          twoFactorPending: {
            userId: data.user_id,
            target: data.target,
            devCode: data.dev_code,
          },
        });
        return {success: false, requires2FA: true};
      }

      await secureStorage.saveToken(data.token);
      const {data: profile} = await apiClient.get<User>(ENDPOINTS.profile);
      set({user: profile, isAuthenticated: true, isSubmitting: false, twoFactorPending: null});
      return {success: true};
    } catch (err) {
      await secureStorage.clearToken();
      set({
        isSubmitting: false,
        twoFactorPending: null,
        error: extractErrorMessage(err, 'Identifiants incorrects.'),
      });
      return {success: false};
    }
  },

  verify2FA: async (code: string) => {
    const pending = get().twoFactorPending;
    if (!pending) return false;

    set({isSubmitting: true, error: null});
    try {
      const {data} = await apiClient.post<any>(ENDPOINTS.security2FAVerify, {
        user_id: pending.userId,
        code: code.trim(),
      });

      await secureStorage.saveToken(data.token);
      const {data: profile} = await apiClient.get<User>(ENDPOINTS.profile);
      set({
        user: profile,
        isAuthenticated: true,
        isSubmitting: false,
        twoFactorPending: null,
      });
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Code 2FA incorrect ou expiré.'),
      });
      return false;
    }
  },

  cancel2FA: () => {
    set({twoFactorPending: null, error: null});
  },

  registerCompany: async (payload) => {
    set({isSubmitting: true, error: null});
    try {
      const {data} = await apiClient.post<{token: string; user: User; company: any}>(
        ENDPOINTS.companyRegister,
        payload,
      );
      await secureStorage.saveToken(data.token);
      set({user: data.user, isAuthenticated: true, isSubmitting: false});
      return true;
    } catch (err) {
      await secureStorage.clearToken();
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, "Échec de la création de l'entreprise."),
      });
      return false;
    }
  },

  logout: async () => {
    await secureStorage.clearToken();
    set({user: null, isAuthenticated: false, twoFactorPending: null});
  },

  clearError: () => set({error: null}),
}));

export const useIsAdmin = () => useAuthStore(s => s.user?.user_type === 'ADMIN');
export const useIsPrimaryAdmin = () => useAuthStore(s => !!s.user?.is_primary_admin);
