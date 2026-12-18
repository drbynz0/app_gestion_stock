import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';

/**
 * Le backend exige à la fois l'email ET le nom d'utilisateur pour
 * demander un code (voir reset_password/views.py: request_reset_code).
 */
export const resetPasswordService = {
  requestCode: (email: string, username: string) =>
    apiClient.post(ENDPOINTS.requestResetCode, {email, username}),
  verifyCode: (email: string, code: string) =>
    apiClient.post(ENDPOINTS.verifyResetCode, {email, code}),
  confirmNewPassword: (email: string, newPassword: string) =>
    apiClient.post(ENDPOINTS.confirmResetPassword, {email, new_password: newPassword}),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post(ENDPOINTS.changePassword, {
      current_password: currentPassword,
      new_password: newPassword,
    }),
};
