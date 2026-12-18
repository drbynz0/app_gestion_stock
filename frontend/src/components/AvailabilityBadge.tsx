// screens/onboarding/components/AvailabilityBadge.tsx
import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import type {AvailabilityStatus} from '../hooks/useUsernameAvailability';

const LABELS: Record<AvailabilityStatus, string> = {
  idle: '',
  invalid: 'Format invalide',
  checking: 'Vérification…',
  available: 'Identifiant disponible',
  taken: 'Identifiant déjà utilisé',
  error: 'Vérification impossible',
};

const ICONS: Record<AvailabilityStatus, string> = {
  idle: '',
  invalid: 'alert-circle-outline',
  checking: 'loading',
  available: 'check-circle',
  taken: 'close-circle',
  error: 'alert-circle-outline',
};

export function AvailabilityBadge({status}: {status: AvailabilityStatus}) {
  const theme = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: status === 'idle' ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [status, opacity]);

  if (status === 'idle') return null;

  const color =
    status === 'available'
      ? '#00C896'
      : status === 'checking'
      ? theme.colors.onSurfaceVariant
      : theme.colors.error;

  return (
    <Animated.View style={[styles.row, {opacity}]}>
      <View style={styles.badge}>
        <Icon source={ICONS[status]} size={14} color={color} />
        <Text style={[styles.label, {color}]}>{LABELS[status]}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {marginTop: 4},
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  label: {fontSize: 12, fontWeight: '700'},
});