import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text} from 'react-native-paper';
import {stockStatusColors, radii, spacing} from '@theme/theme';

interface Props {
  stock: number;
  minThreshold?: number;
}

export function StockStatusBadge({stock, minThreshold = 5}: Props) {
  let status = stockStatusColors.inStock;
  if (stock <= 0) {
    status = stockStatusColors.outOfStock;
  } else if (stock <= minThreshold) {
    status = stockStatusColors.lowStock;
  }

  return (
    <View style={[styles.badge, {backgroundColor: status.bg, borderColor: status.border}]}>
      <View style={[styles.dot, {backgroundColor: status.dot}]} />
      <Text variant="labelSmall" style={[styles.label, {color: status.text}]}>
        {status.label} ({stock})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
