import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text} from 'react-native-paper';
import {radii, statusColors} from '@theme/theme';
import {OrderStatus} from '@app-types/models';

const LABELS: Record<OrderStatus, string> = {
  pending: 'En attente',
  processing: 'En cours',
  toPay: 'À payer',
  completed: 'Terminée',
  cancelled: 'Annulée',
};

export function StatusBadge({status}: {status: OrderStatus}) {
  const color = statusColors[status] ?? '#94A3B8';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: `${color}18`,
          borderColor: `${color}35`,
        },
      ]}>
      <View style={[styles.dot, {backgroundColor: color}]} />
      <Text style={[styles.text, {color}]}>
        {LABELS[status] ?? status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

