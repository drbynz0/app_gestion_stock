import React from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Image, Pressable, Modal } from 'react-native';
import { Text, HelperText, Icon, IconButton, useTheme, TextInput } from 'react-native-paper';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigation } from '@react-navigation/native';

import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthStackParamList } from '@app-types/navigation';
import { useAuthStore } from '@store/authStore';
import { useBrandingStore } from '@store/brandingStore';
import { FormTextInput } from '@components/FormTextInput';
import { spacing, radii, shadows } from '@theme/theme';
import Svg, { Defs, LinearGradient, Stop, Circle } from 'react-native-svg';

const schema = z.object({
  username: z.string().min(1, "Le nom d'utilisateur est requis"),
  password: z.string().min(1, 'Le mot de passe est requis'),
});
type FormData = z.infer<typeof schema>;

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

/** Decorative SVG background blobs */
function BackgroundDecor() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 800">
        <Defs>
          <LinearGradient id="blob1" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#6fc6e0" stopOpacity="0.15" />
            <Stop offset="100%" stopColor="#00D2FF" stopOpacity="0.05" />
          </LinearGradient>
          <LinearGradient id="blob2" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0%" stopColor="#A55EEA" stopOpacity="0.1" />
            <Stop offset="100%" stopColor="#00D2FF" stopOpacity="0.05" />
          </LinearGradient>
        </Defs>
        <Circle cx="50" cy="120" r="150" fill="url(#blob1)" />
        <Circle cx="350" cy="650" r="180" fill="url(#blob2)" />
      </Svg>
    </View>
  );
}

export function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { login, verify2FA, cancel2FA, twoFactorPending, isSubmitting, error, clearError } = useAuthStore();
  const branding = useBrandingStore(s => s.branding);
  const theme = useTheme();

  const [twoFactorCode, setTwoFactorCode] = React.useState('');

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = async (values: FormData) => {
    clearError();
    await login(values.username, values.password);
  };

  const onVerify2FASubmit = async () => {
    if (twoFactorCode.trim().length === 6) {
      await verify2FA(twoFactorCode.trim());
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackgroundDecor />
      <IconButton
        icon="help-circle-outline"
        accessibilityLabel="Découvrir l'application"
        onPress={() => navigation.navigate('AppOverview')}
        iconColor={theme.colors.primary}
        containerColor={theme.colors.surface}
        style={[styles.helpButton, {top: insets.top + spacing.xs}]}
      />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Logo & Brand Identity */}
        <View style={styles.brandSection}>
          <View>
            {branding.logoUri ? (
              <Image source={{ uri: branding.logoUri }} style={styles.logo} resizeMode="contain" />
            ) : (
              <Icon source="cube-outline" size={36} color="#6fc6e0" />
            )}
          </View>

          <Text variant="headlineMedium" style={[styles.appName, { color: theme.colors.onSurface }]}>
            {branding.appName}
          </Text>
          <Text variant="bodyMedium" style={[styles.tagline, { color: theme.colors.onSurface }]}>
            Gestion de stock intelligente
          </Text>
        </View>

        {/* Login Card – Glassmorphism */}
        <View style={[styles.formCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.formHeader}>
            <Text variant="titleLarge" style={[styles.formTitle, { color: theme.colors.onSurface }]}>
              Bienvenue
            </Text>
            <Text variant="bodySmall" style={[styles.formSubtitle, { color: theme.colors.onSurface }]}>
              Connectez-vous à votre espace de gestion
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputFlex}>
              <FormTextInput
                control={control}
                name="username"
                label="Nom d'utilisateur"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputFlex}>
              <FormTextInput
                control={control}
                name="password"
                label="Mot de passe"
                secureTextEntry
              />
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Icon source="alert-circle-outline" size={16} color="#FF4757" />
              <HelperText type="error" style={styles.errorText}>{error}</HelperText>
            </View>
          ) : null}

          {/* Login Button – Gradient feel */}
          <Pressable
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.loginButton,
              { backgroundColor: '#6fc6e0' },
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              isSubmitting && { opacity: 0.6 },
            ]}>
            {isSubmitting ? (
              <Text style={styles.loginButtonText}>Connexion en cours...</Text>
            ) : (
              <View style={styles.loginButtonContent}>
                <Text style={styles.loginButtonText}>Se connecter</Text>
                <Icon source="arrow-right" size={18} color="#051A11" />
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('ForgotPassword')}
            style={({ pressed }) => [styles.forgotButton, pressed && { opacity: 0.65 }]}>
            <Text style={[styles.forgotText, {color: theme.colors.onSurfaceVariant}]}>
              Mot de passe oublié ?
            </Text>
          </Pressable>
        </View>

        {/* Separator */}
        <View style={styles.separatorRow}>
          <View style={styles.separatorLine} />
          <View style={[styles.separatorPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.surface }]}>
            <Text style={[styles.separatorText, {color: theme.colors.onSurfaceVariant}]}>OU</Text>
          </View>
          <View style={styles.separatorLine} />
        </View>

        {/* Company Registration CTA */}
        <Pressable
          onPress={() => navigation.navigate('CompanyOnboarding')}
          style={({ pressed }) => [
            styles.registerCard,
            {
              backgroundColor: theme.colors.surface,
            },
            pressed && { opacity: 0.85, borderColor: 'rgba(0, 210, 255, 0.4)' },
          ]}>
          <View style={styles.registerTextCol}>
            <Text variant="titleSmall" style={[styles.registerTitle, { color: theme.colors.onSurface }]}>
              Créer un compte entreprise
            </Text>
            <Text variant="bodySmall" style={[styles.registerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Configuration en 2 minutes · Essai gratuit
            </Text>
          </View>
          <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
        </Pressable>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerDot} />
          <Text style={styles.footerText}>
            Plateforme B2B sécurisée
          </Text>
          <View style={styles.footerDot} />
        </View>
      </ScrollView>

      {/* Modal Authentification à Deux Facteurs (2FA) */}
      <Modal visible={!!twoFactorPending} transparent animationType="fade">
        <View style={styles.twoFaOverlay}>
          <View style={[styles.twoFaCard, { backgroundColor: '#0F1523', borderColor: 'rgba(0, 229, 153, 0.3)' }]}>
            <View style={[styles.twoFaIconWrap, { backgroundColor: '#6fc6e01f' }]}>
              <Icon source="shield-lock-outline" size={32} color="#6fc6e0" />
            </View>
            <Text variant="titleLarge" style={styles.twoFaTitle}>
              Vérification 2FA
            </Text>
            <Text style={styles.twoFaSubtitle}>
              Un code à 6 chiffres a été envoyé à {twoFactorPending?.target}. Saisissez-le pour finaliser votre connexion.
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Code à 6 chiffres"
              value={twoFactorCode}
              onChangeText={setTwoFactorCode}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.twoFaInput}
              outlineColor="rgba(255, 255, 255, 0.15)"
              activeOutlineColor="#6fc6e0"
              textColor="#FFFFFF"
            />

            {twoFactorPending?.devCode ? (
              <Pressable
                onPress={() => setTwoFactorCode(twoFactorPending.devCode || '')}
                style={({ pressed }) => [
                  {
                    alignSelf: 'center',
                    marginTop: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: '#6fc6e01f',
                    borderWidth: 1,
                    borderColor: 'rgba(0, 229, 153, 0.3)',
                  },
                  pressed && { opacity: 0.75 },
                ]}>
                <Text style={{ color: '#6fc6e0', fontSize: 12, fontWeight: '700' }}>
                  Code de sécurité : {twoFactorPending.devCode} (Cliquer pour remplir)
                </Text>
              </Pressable>
            ) : null}

            {error ? (
              <View style={[styles.errorBox, { marginTop: 8 }]}>
                <Icon source="alert-circle-outline" size={16} color="#FF4757" />
                <HelperText type="error" style={styles.errorText}>{error}</HelperText>
              </View>
            ) : null}

            <Pressable
              onPress={onVerify2FASubmit}
              disabled={isSubmitting || twoFactorCode.trim().length !== 6}
              style={({ pressed }) => [
                styles.loginButton,
                { backgroundColor: '#6fc6e0', marginTop: spacing.md, width: '100%' },
                pressed && { opacity: 0.85 },
                (isSubmitting || twoFactorCode.trim().length !== 6) && { opacity: 0.5 },
              ]}>
              <Text style={styles.loginButtonText}>
                {isSubmitting ? 'Vérification...' : 'Confirmer'}
              </Text>
            </Pressable>

            <Pressable onPress={cancel2FA} style={styles.twoFaCancelBtn}>
              <Text style={styles.twoFaCancelText}>Annuler</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    paddingVertical: 40,
  },
  helpButton: {
    position: 'absolute',
    zIndex: 1,
    right: spacing.md,
    margin: 0,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoGlow: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    ...shadows.glowGreen,
    opacity: 0.4,
  },
  logo: { width: 42, height: 42 },
  appName: {
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: spacing.xs,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.45)',
    marginTop: 4,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  formCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  formHeader: {
    marginBottom: spacing.lg,
  },
  formTitle: {
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  formSubtitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    marginTop: 4,
  },
  inputGroup: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  inputFlex: {
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 12,
  },
  loginButton: {
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glowGreen,
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loginButtonText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.2,
  },
  forgotButton: {
    alignSelf: 'center',
    marginTop: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  forgotText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 13,
    fontWeight: '600',
  },
  separatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    paddingHorizontal: 20,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  separatorPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginHorizontal: 12,
  },
  separatorText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
  },
  registerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    gap: spacing.md,
  },
  registerIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerTextCol: {
    flex: 1,
  },
  registerTitle: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  registerSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    marginTop: 2,
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    gap: 8,
  },
  footerDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.25)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  twoFaOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  twoFaCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  twoFaIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  twoFaTitle: {
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    marginBottom: 4,
    textAlign: 'center',
  },
  twoFaSubtitle: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  devCodeBadge: {
    backgroundColor: '#6fc6e01a',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 153, 0.3)',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: spacing.md,
  },
  devCodeText: {
    color: '#6fc6e0',
    fontSize: 11,
    fontWeight: '700',
  },
  twoFaInput: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 6,
  },
  twoFaCancelBtn: {
    marginTop: spacing.md,
    paddingVertical: 8,
  },
  twoFaCancelText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '700',
    fontSize: 13,
  },
});
