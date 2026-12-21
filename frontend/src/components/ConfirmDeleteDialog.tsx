import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Pressable, StyleSheet, View} from 'react-native';
import {Button, Icon, IconButton, Portal, Text, useTheme} from 'react-native-paper';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {spacing} from '@theme/theme';

type Props = {
  visible: boolean;
  title: string;
  description: string;
  loading?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Bottom anchored confirmation panel, shared by delete actions across the app. */
export function ConfirmDeleteDialog({visible, title, description, loading, error, onCancel, onConfirm}: Props) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const entrance = useRef(new Animated.Value(72)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const wasVisible = useRef(false);
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      wasVisible.current = true;
      setMounted(true);
      if (reduceMotion) {
        entrance.setValue(0);
        opacity.setValue(1);
        return;
      }
      entrance.setValue(72);
      opacity.setValue(0);
      const enter = Animated.parallel([
        Animated.timing(entrance, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {toValue: 1, duration: 220, useNativeDriver: true}),
      ]);
      enter.start();
      return () => enter.stop();
    }

    if (!wasVisible.current) return;
    wasVisible.current = false;
    if (reduceMotion) {
      setMounted(false);
      entrance.setValue(0);
      opacity.setValue(0);
      return;
    }
    const exit = Animated.parallel([
      Animated.timing(entrance, {
        toValue: 72,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {toValue: 0, duration: 200, useNativeDriver: true}),
    ]);
    exit.start(({finished}) => {
      if (finished) setMounted(false);
    });
    return () => exit.stop();
  }, [entrance, opacity, reduceMotion, visible]);

  if (!mounted) return null;

  return (
    <Portal>
      <Animated.View style={[styles.overlay, {opacity}]} accessibilityViewIsModal accessibilityRole="alert">
        <Pressable
          style={StyleSheet.absoluteFill}
          disabled={loading || !visible}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Fermer la confirmation"
        />
        <Animated.View
          style={[
            styles.sheet,
            {backgroundColor: theme.colors.background, transform: [{translateY: entrance}]},
          ]}>
          <IconButton
            icon="close"
            size={24}
            disabled={loading || !visible}
            onPress={onCancel}
            accessibilityLabel="Fermer"
            style={styles.close}
          />
          <View style={[styles.iconWrap, {borderColor: theme.colors.error}]}>
            <Icon source="alert-circle-outline" size={24} color={theme.colors.error} />
          </View>
          <Text style={[styles.title, {color: theme.colors.onSurface}]}>{title}</Text>
          <Text style={[styles.description, {color: theme.colors.onSurfaceVariant}]}>{description}</Text>
          {error ? <Text style={[styles.error, {color: theme.colors.error}]}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button disabled={loading || !visible} onPress={onCancel} textColor={theme.colors.onSurface}>
              Annuler
            </Button>
            <Button
              mode="contained"
              loading={loading}
              disabled={loading || !visible}
              buttonColor={theme.colors.errorContainer}
              textColor={theme.colors.error}
              onPress={onConfirm}>
              Supprimer
            </Button>
          </View>
        </Animated.View>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  sheet: {
    width: '100%',
    minHeight: 250,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 44,
    borderTopRightRadius: 44,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  close: {position: 'absolute', top: spacing.xs, right: spacing.xs},
  iconWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 22,
  },
  title: {maxWidth: '100%', marginTop: spacing.sm, fontSize: 22, lineHeight: 28, fontWeight: '900', textAlign: 'center'},
  description: {maxWidth: 600, marginTop: spacing.sm, fontSize: 14, lineHeight: 21, textAlign: 'center'},
  error: {marginTop: spacing.sm, fontSize: 13, lineHeight: 19, textAlign: 'center'},
  actions: {width: '100%', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg},
});
