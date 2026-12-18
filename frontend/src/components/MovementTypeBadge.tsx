import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, Icon} from 'react-native-paper';
import {StockMovementType} from '@app-types/models';
import {movementColors, radii, spacing} from '@theme/theme';

interface Props {
  type: StockMovementType;
  quantity?: number;
}

export function MovementTypeBadge({type, quantity}: Props) {
  const meta = movementColors[type] || {
    text: '#64748B',
    bg: '#F1F5F9',
    icon: 'help-circle-outline',
    label: type,
  };

  const isPositive = type === 'RECEIPT';
  const isNegative = type === 'ISSUE';

  return (
    <View style={[styles.badge, {backgroundColor: meta.bg}]}>
      <Icon source={meta.icon} size={14} color={meta.text} />
      <Text variant="labelSmall" style={[styles.label, {color: meta.text}]}>
        {meta.label}
        {quantity !== undefined ? ` : ${isPositive ? '+' : isNegative ? '-' : ''}${quantity}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '700',
    fontSize: 11,
  },
});
