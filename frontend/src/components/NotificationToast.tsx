import React, {useEffect, useRef} from 'react';
import {Animated, Easing, Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text, useTheme} from 'react-native-paper';
import Toast from 'react-native-toast-message';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {radii, spacing} from '@theme/theme';

export type NotificationToastVariant = 'success' | 'error' | 'info';

interface Props {
  variant: NotificationToastVariant;
  title?: string;
  description?: string;
  isVisible: boolean;
}

const ICONS: Record<NotificationToastVariant, string> = {
  success: 'check',
  error: 'alert-circle-outline',
  info: 'information-outline',
};

export function NotificationToast({variant, title, description, isVisible}: Props) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const entrance = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.55)).current;
  const iconRotation = useRef(new Animated.Value(-0.15)).current;
  const wasVisible = useRef(false);
  const accent = variant === 'error' ? theme.colors.error : theme.colors.primary;

  useEffect(() => {
    if (!isVisible) {
      if (!wasVisible.current || reduceMotion) {
        entrance.setValue(0);
        iconScale.setValue(0.55);
        iconRotation.setValue(-0.15);
        wasVisible.current = false;
        return;
      }

      wasVisible.current = false;
      const exit = Animated.parallel([
        Animated.timing(entrance, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(iconScale, {toValue: 0.8, duration: 170, useNativeDriver: true}),
        Animated.timing(iconRotation, {toValue: -0.08, duration: 170, useNativeDriver: true}),
      ]);
      exit.start();
      return () => exit.stop();
    }

    if (reduceMotion) {
      entrance.setValue(1);
      iconScale.setValue(1);
      iconRotation.setValue(0);
      wasVisible.current = true;
      return;
    }

    wasVisible.current = true;
    entrance.setValue(0);
    iconScale.setValue(0.55);
    iconRotation.setValue(-0.15);
    const animation = Animated.parallel([
      Animated.timing(entrance, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(70),
        Animated.parallel([
          Animated.spring(iconScale, {toValue: 1, useNativeDriver: true, damping: 9, stiffness: 190}),
          Animated.timing(iconRotation, {toValue: 0, duration: 240, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true}),
        ]),
      ]),
    ]);
    animation.start();
    return () => animation.stop();
  }, [description, entrance, iconRotation, iconScale, isVisible, reduceMotion, title, variant]);

  const rotation = iconRotation.interpolate({inputRange: [-0.15, 0], outputRange: ['-24deg', '0deg']});

  return (
    <Animated.View
      accessibilityRole="alert"
      style={[
        styles.card,
        {backgroundColor: theme.colors.background, borderColor: theme.colors.outline},
        {
          opacity: entrance,
          transform: [{translateY: entrance.interpolate({inputRange: [0, 1], outputRange: [54, 0]})}],
        },
      ]}>
      <Pressable onPress={() => Toast.hide()} accessibilityRole="button" accessibilityLabel="Fermer la notification" style={styles.close}>
        <Icon source="close" size={21} color={theme.colors.onSurfaceVariant} />
      </Pressable>
      <Animated.View style={[styles.iconWrap, {borderColor: accent, transform: [{scale: iconScale}, {rotate: rotation}]}]}>
        <Icon source={ICONS[variant]} size={23} color={accent} />
      </Animated.View>
      <View style={styles.copy}>
        <Text style={[styles.title, {color: theme.colors.onSurface}]}>{title || 'Notification'}</Text>
        {description ? <Text style={[styles.description, {color: theme.colors.onSurfaceVariant}]}>{description}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 144,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderTopLeftRadius: 44,
    borderTopRightRadius: 44,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderWidth: 0,
  },
  close: {position: 'absolute', top: spacing.md, right: spacing.md, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', zIndex: 1},
  iconWrap: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, borderWidth: 2},
  copy: {width: '100%', alignItems: 'center', marginTop: 12},
  title: {maxWidth: '100%', fontSize: 22, lineHeight: 28, fontWeight: '800', textAlign: 'center'},
  description: {maxWidth: '100%', marginTop: spacing.xs, fontSize: 13, lineHeight: 19, textAlign: 'center'},
});
