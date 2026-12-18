import React from 'react';
import {usePermissions} from '@hooks/usePermissions';
import {SellerPrivileges} from '@app-types/models';

interface Props {
  privilege: keyof SellerPrivileges;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGate({privilege, children, fallback = null}: Props) {
  const {can} = usePermissions();
  return <>{can(privilege) ? children : fallback}</>;
}
