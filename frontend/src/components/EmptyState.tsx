import React from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {radii, spacing} from '@theme/theme';

interface Props {
  icon?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'archive-outline',
  title,
  description,
  actionLabel,
  onAction,
}: Props) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      {/* Icon avec halo */}
      <View style={styles.iconWrapper}>
        <View style={[styles.iconHalo, {backgroundColor: 'rgba(0, 229, 153, 0.06)'}]} />
        <View style={[styles.iconCircle, {backgroundColor: '#6fc6e01a', borderColor: 'rgba(0, 229, 153, 0.2)'}]}>
          <Icon source={icon} size={32} color="#6fc6e0" />
        </View>
      </View>

      <Text variant="titleMedium" style={[styles.title, {color: theme.colors.onSurface}]}>{title}</Text>
      {description ? (
        <Text variant="bodyMedium" style={styles.description}>{description}</Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({pressed}) => [
            styles.actionBtn,
            {backgroundColor: '#6fc6e01f', borderColor: '#6fc6e040'},
            pressed && {opacity: 0.75},
          ]}>
          <Icon source="plus" size={16} color="#6fc6e0" />
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconHalo: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: {
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  description: {
    marginTop: 8,
    opacity: 0.45,
    textAlign: 'center',
    lineHeight: 20,
    fontSize: 13,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.lg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  actionText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 13,
  },
});
