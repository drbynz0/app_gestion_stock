import React, {useEffect, useRef} from 'react';
import {View, StyleSheet, Animated, Easing} from 'react-native';
import {useTheme} from 'react-native-paper';
import {radii, spacing} from '@theme/theme';

// SkeletonList uses inline theme access via a wrapping component
function SkeletonCard() {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.outline,
        },
      ]}>
      <SkeletonLoader width={48} height={48} borderRadius={radii.md} />
      <View style={styles.cardContent}>
        <SkeletonLoader width="65%" height={16} />
        <SkeletonLoader width="40%" height={12} style={{marginTop: 8}} />
        <SkeletonLoader width="30%" height={10} style={{marginTop: 6}} />
      </View>
      <SkeletonLoader width={60} height={28} borderRadius={radii.xs} />
    </View>
  );
}

interface Props {
  width?: number | `${number}%` | '100%' | 'auto';
  height?: number;
  borderRadius?: number;
  style?: object;
}

export function SkeletonLoader({
  width = '100%',
  height = 20,
  borderRadius = radii.sm,
  style,
}: Props) {
  const theme = useTheme();
  const shimmer = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 0.7,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0.3,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [shimmer]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.colors.surfaceVariant,
          opacity: shimmer,
        },
        style,
      ]}
    />
  );
}

export function SkeletonList({count = 4}: {count?: number}) {
  return (
    <View style={styles.list}>
      {Array.from({length: count}).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    // Animated opacity handles the shimmer
  },
  list: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.md,
  },
  cardContent: {
    flex: 1,
  },
});
