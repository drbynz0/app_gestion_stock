import React from 'react';
import {Appbar} from 'react-native-paper';
import {useBrandingStore} from '@store/brandingStore';

interface Props {
  title: string;
  onMenuPress?: () => void;
  onBack?: () => void;
  actions?: React.ReactNode;
}

export function AppHeader({title, onMenuPress, onBack, actions}: Props) {
  const companyName = useBrandingStore(s => s.branding.companyName);
  return (
    <Appbar.Header elevated>
      {onBack ? <Appbar.BackAction accessibilityLabel="Retour" onPress={onBack} /> : null}
      {onMenuPress ? <Appbar.Action accessibilityLabel="Ouvrir le menu" icon="menu" onPress={onMenuPress} /> : null}
      <Appbar.Content title={title} subtitle={onMenuPress ? companyName : undefined} />
      {actions}
    </Appbar.Header>
  );
}
