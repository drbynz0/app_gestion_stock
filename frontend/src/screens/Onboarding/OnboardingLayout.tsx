// screens/onboarding/OnboardingLayout.tsx
import React, {useEffect, useRef} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {spacing, radii, shadows} from '@theme/theme';

interface Props {
  stepIndex: number;
  title: string;
  subtitle: string;
  direction: 'forward' | 'backward';
  canGoBack: boolean;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  nextLoading?: boolean;
  nextDisabled?: boolean;
  error?: string | null;
  children: React.ReactNode;
}

export function OnboardingLayout({
  stepIndex,
  title,
  subtitle,
  direction,
  canGoBack,
  onBack,
  onNext,
  nextLabel,
  nextLoading,
  nextDisabled,
  error,
  children,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  // Animation d'entrée du contenu (fade + slide)
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslate = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    contentOpacity.setValue(0);
    contentTranslate.setValue(direction === 'forward' ? 24 : -24);

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslate, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [stepIndex, direction, contentOpacity, contentTranslate]);

  return (
    <KeyboardAvoidingView
      style={[styles.root, {backgroundColor: theme.colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
    >
      {/* Header : bouton retour */}
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <View style={styles.headerRow}>
          {canGoBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Retour"
              style={({pressed}) => [
                styles.backCircle,
                {backgroundColor: theme.colors.surfaceVariant},
                pressed && {opacity: 0.7},
              ]}
            >
              <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
            </Pressable>
          ) : (
            <View style={styles.backCircle} />
          )}
        </View>
      </View>

      {/* Contenu scrollable */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: contentOpacity,
            transform: [{translateX: contentTranslate}],
          }}
        >
          <Text variant="headlineMedium" style={[styles.title, {color: theme.colors.onSurface}]}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
            {subtitle}
          </Text>

          <View style={styles.fields}>{children}</View>

          {error ? (
            <View style={[styles.errorBox, {backgroundColor: theme.colors.errorContainer}]}>
              <Icon source="alert-circle-outline" size={18} color={theme.colors.error} />
              <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {/* Footer : action principale */}
      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, spacing.md),
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.outline,
          },
        ]}
      >
        <Pressable
          onPress={onNext}
          disabled={nextLoading || nextDisabled}
          style={({pressed}) => [
            styles.primaryBtn,
            {
              backgroundColor: theme.colors.primary,
              shadowColor: theme.colors.primary,
              width: '100%',
            },
            (nextLoading || nextDisabled) && {opacity: 0.5},
            pressed && {opacity: 0.9, transform: [{scale: 0.98}]},
          ]}
        >
          <Text style={[styles.primaryBtnText, {color: theme.colors.onPrimary}]}>
            {nextLoading ? 'Chargement…' : nextLabel}
          </Text>
          {!nextLoading && (
            <Icon source="arrow-right" size={18} color={theme.colors.onPrimary} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  header: {paddingHorizontal: spacing.lg, paddingBottom: spacing.sm},
  headerRow: {flexDirection: 'row', alignItems: 'center'},
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl},
  title: {fontWeight: '800', letterSpacing: -0.5, marginBottom: spacing.xs},
  subtitle: {lineHeight: 20, marginBottom: spacing.lg},
  fields: {gap: spacing.sm},
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.sm,
    borderRadius: radii.md,
    marginTop: spacing.md,
  },
  errorText: {flex: 1, fontSize: 13, fontWeight: '600'},
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  primaryBtnText: {fontWeight: '800', fontSize: 15, letterSpacing: 0.2},
});