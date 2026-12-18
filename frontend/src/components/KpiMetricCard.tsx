import React from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {radii, spacing, shadows} from '@theme/theme';

interface Props {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  color?: string;
  trend?: string;
  trendUp?: boolean;
  onPress?: () => void;
  fullWidth?: boolean;
}

export function KpiMetricCard({
  title,
  value,
  subtitle,
  icon,
  color,
  trend,
  trendUp = true,
  onPress,
  fullWidth = false,
}: Props) {
  const theme = useTheme();
  const accentColor = color || theme.colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({pressed}) => [
        styles.card,
        fullWidth ? styles.fullWidth : styles.halfWidth,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outline,
        },
        pressed && {opacity: 0.85, transform: [{scale: 0.98}]},
      ]}>
      {/* Top: Icon + Chevron */}
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, {backgroundColor: `${accentColor}15`, borderColor: `${accentColor}25`}]}>
          <Icon source={icon} size={20} color={accentColor} />
        </View>
        {onPress && (
          <View style={styles.chevronWrap}>
            <Icon source="chevron-right" size={16} color="rgba(255, 255, 255, 0.2)" />
          </View>
        )}
      </View>

      {/* Value */}
      <Text variant="headlineSmall" style={[styles.value, {color: accentColor}]}>
        {value}
      </Text>

      {/* Title */}
      <Text variant="labelMedium" style={styles.title}>
        {title}
      </Text>

      {/* Trend or Subtitle */}
      {trend ? (
        <View style={[styles.trendBadge, {backgroundColor: trendUp ? '#6fc6e01a' : 'rgba(255, 71, 87, 0.1)'}]}>
          <Icon source={trendUp ? 'trending-up' : 'trending-down'} size={12} color={trendUp ? '#6fc6e0' : '#FF4757'} />
          <Text style={[styles.trendText, {color: trendUp ? '#6fc6e0' : '#FF4757'}]}>{trend}</Text>
        </View>
      ) : subtitle ? (
        <Text variant="bodySmall" style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: spacing.md,
  },
  halfWidth: {
    width: '48%',
  },
  fullWidth: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chevronWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  value: {
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 2,
    fontSize: 26,
  },
  title: {
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 0.2,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginTop: 6,
  },
  trendText: {
    fontWeight: '700',
    fontSize: 11,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.35)',
  },
});
