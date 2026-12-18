import React, {useEffect, useRef} from 'react';
import {Animated, Easing, Pressable, StyleSheet, ViewStyle, StyleProp} from 'react-native';
import {Icon, Text, useTheme} from 'react-native-paper';
import {PermissionGate} from '@components/PermissionGate';
import {SellerPrivileges} from '@app-types/models';
import {radii, shadows, spacing} from '@theme/theme';
import {haptics} from '@utils/haptics';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {SvgIcon} from '@components/SvgIcon';

interface AppFABProps {
  icon?: string;
  label?: string;
  onPress: () => void;
  privilege?: keyof SellerPrivileges;
  style?: StyleProp<ViewStyle>;
  color?: string;
  backgroundColor?: string;
  visible?: boolean;
  animateVisibility?: boolean;
  useSvgIcon?: boolean;
}

export function AppFAB({
  icon = 'plus',
  label,
  onPress,
  privilege,
  style,
  color = '#051A11',
  backgroundColor,
  visible = true,
  animateVisibility = false,
  useSvgIcon = false,
}: AppFABProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const translateX = useRef(new Animated.Value(visible ? 0 : 110)).current;
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const bg = backgroundColor || theme.colors.primary || '#6fc6e0';

  useEffect(() => {
    if (!animateVisibility) return;
    if (reduceMotion) {
      translateX.setValue(visible ? 0 : 110);
      opacity.setValue(visible ? 1 : 0);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(translateX, {
        toValue: visible ? 0 : 110,
        duration: 220,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: visible ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [animateVisibility, opacity, reduceMotion, translateX, visible]);

  const handlePress = () => {
    haptics.impactLight();
    onPress();
  };

  const fabButton = (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.fabPosition,
        style,
        animateVisibility && {opacity, transform: [{translateX}]},
      ]}>
      <Pressable
        onPress={handlePress}
        disabled={!visible}
        style={({pressed}) => [
          styles.fabContainer,
          {backgroundColor: bg},
          label ? styles.fabExtended : styles.fabCircle,
          pressed && {transform: [{scale: 0.94}], opacity: 0.92},
        ]}>
        {useSvgIcon ? <SvgIcon name={icon} size={24} color={color} /> : <Icon source={icon} size={24} color={color} />}
        {label ? <Text style={[styles.fabLabel, {color}]}>{label}</Text> : null}
      </Pressable>
    </Animated.View>
  );

  if (privilege) {
    return <PermissionGate privilege={privilege}>{fabButton}</PermissionGate>;
  }

  return fabButton;
}

const styles = StyleSheet.create({
  fabPosition: {
    position: 'absolute',
    right: spacing.md,
    bottom: 84, // Au dessus de la barre de navigation flottante
    zIndex: 99,
  },
  fabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glowGreen,
  },
  fabCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  fabExtended: {
    flexDirection: 'row',
    height: 50,
    paddingHorizontal: 20,
    borderRadius: radii.pill,
    gap: 8,
  },
  fabLabel: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
