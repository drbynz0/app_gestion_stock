import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTheme} from 'react-native-paper';
import {SkeletonLoader} from '@components/SkeletonLoader';
import {radii, spacing} from '@theme/theme';

export function LoadingScreen({label = 'Chargement...'}: {label?: string}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={styles.header}>
        <SkeletonLoader width={42} height={42} borderRadius={radii.md} />
        <View style={styles.headerText}>
          <SkeletonLoader width="62%" height={17} />
          <SkeletonLoader width="40%" height={11} style={styles.headerSubline} />
        </View>
      </View>

      <View style={[styles.panel, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
        <SkeletonLoader width="48%" height={14} />
        <SkeletonLoader width="100%" height={52} borderRadius={radii.md} style={styles.field} />
        <SkeletonLoader width="48%" height={14} style={styles.label} />
        <SkeletonLoader width="100%" height={52} borderRadius={radii.md} style={styles.field} />
        <SkeletonLoader width="35%" height={14} style={styles.label} />
        <SkeletonLoader width="100%" height={90} borderRadius={radii.md} style={styles.field} />
      </View>

      <SkeletonLoader width="100%" height={52} borderRadius={radii.lg} style={styles.action} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, padding: spacing.md, paddingTop: spacing.xl},
  header: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg},
  headerText: {flex: 1, gap: spacing.xs},
  headerSubline: {marginTop: 2},
  panel: {padding: spacing.md, borderRadius: radii.lg, borderWidth: 1},
  field: {marginTop: spacing.xs, marginBottom: spacing.sm},
  label: {marginTop: spacing.sm},
  action: {marginTop: spacing.lg},
});
