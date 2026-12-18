import React from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {Icon, Text, useTheme} from 'react-native-paper';
import {radii, spacing} from '@theme/theme';

interface Props {
  title?: string;
  description?: string;
  actionLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Impossible de charger les données',
  description = 'Vérifiez votre connexion puis réessayez.',
  actionLabel = 'Réessayer',
  onRetry,
}: Props) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {/* Error icon with halo */}
      <View style={styles.iconWrapper}>
        <View style={[styles.iconHalo, {backgroundColor: 'rgba(255, 71, 87, 0.06)'}]} />
        <View style={[styles.iconCircle, {backgroundColor: 'rgba(255, 71, 87, 0.1)', borderColor: 'rgba(255, 71, 87, 0.2)'}]}>
          <Icon source="wifi-alert" size={32} color="#FF4757" />
        </View>
      </View>

      <Text variant="titleMedium" style={styles.title}>{title}</Text>
      <Text variant="bodyMedium" style={styles.description}>{description}</Text>

      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({pressed}) => [
            styles.retryBtn,
            pressed && {opacity: 0.75, transform: [{scale: 0.97}]},
          ]}>
          <Icon source="refresh" size={18} color="#051A11" />
          <Text style={styles.retryText}>{actionLabel}</Text>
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
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  description: {
    marginTop: 8,
    opacity: 0.45,
    textAlign: 'center',
    lineHeight: 20,
    fontSize: 13,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.lg,
    backgroundColor: '#6fc6e0',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radii.pill,
  },
  retryText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 14,
  },
});
