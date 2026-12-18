import {useAuthStore} from '@store/authStore';
import {SellerPrivileges} from '@app-types/models';

type PrivilegeKey = keyof SellerPrivileges;

/**
 * Centralise toute la logique de droits d'accès :
 * - ADMIN : accès total, toujours.
 * - SELLER : dépend des privilèges accordés par l'admin (SellerPrivileges).
 *
 * Utilisation : const {can} = usePermissions();
 *               if (can('add_product')) { ... }
 */
export function usePermissions() {
  const user = useAuthStore(s => s.user);

  const isPrimaryAdmin = Boolean(
    user?.is_primary_admin || 
    (String(user?.user_type || '').toUpperCase() === 'ADMIN' && (user as any)?.company_created_by_id === user?.id)
  );
  const isAdmin = String(user?.user_type || '').toUpperCase() === 'ADMIN' || isPrimaryAdmin;

  const can = (privilege: PrivilegeKey): boolean => {
    if (!user) return false;
    if (isAdmin || isPrimaryAdmin) return true;
    return Boolean(user.privileges?.[privilege]);
  };

  const canManageSellers = isAdmin || isPrimaryAdmin; // gestion de l'équipe réservée aux admins
  const canViewFactures = isAdmin || isPrimaryAdmin;
  const canViewHistorical = isAdmin || isPrimaryAdmin;

  return {isAdmin, isPrimaryAdmin, can, canManageSellers, canViewFactures, canViewHistorical};
}
