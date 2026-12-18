// screens/onboarding/StepEmailVerify.tsx
import React, {useEffect, useRef, useState} from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {ActivityIndicator, Text, Icon, useTheme} from 'react-native-paper';
import {OtpInput} from '@components/OtpInput';
import {apiClient, extractErrorMessage} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {spacing, radii} from '@theme/theme';

interface Props {
  email: string;
  verified: boolean;
  onVerified: () => void;
}

export function StepEmailVerify({email, verified, onVerified}: Props) {
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(60);
  const verificationInProgress = useRef(false);

  // Countdown de renvoi
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setInterval(() => setResendIn(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendIn]);

  const verify = async (value = code) => {
    if (value.length !== 6 || verificationInProgress.current || verified) return;
    verificationInProgress.current = true;
    try {
      setLoading(true);
      setError(null);
      await apiClient.post(ENDPOINTS.securityVerifyCode, {
        target: email,
        code: value,
        type: 'EMAIL',
      });
      onVerified();
    } catch (err) {
      setError(extractErrorMessage(err, 'Code invalide ou expiré.'));
    } finally {
      verificationInProgress.current = false;
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      setError(null);
      await apiClient.post(ENDPOINTS.securitySendCode, {target: email, type: 'EMAIL'});
      setResendIn(60);
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de renvoyer le code.'));
    }
  };

  if (verified) {
    return (
      <View style={styles.successWrap}>
        <View style={[styles.successIcon, {backgroundColor: `${theme.colors.primary}1A`}]}>
          <Icon source="check-circle" size={48} color={theme.colors.primary} />
        </View>
        <Text style={[styles.successTitle, {color: theme.colors.onSurface}]}>
          E-mail vérifié
        </Text>
        <Text style={[styles.successSub, {color: theme.colors.onSurfaceVariant}]}>
          {email}
        </Text>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.emailPill}>
        <Icon source="email-outline" size={16} color={theme.colors.primary} />
        <Text style={[styles.emailText, {color: theme.colors.onSurface}]}>{email}</Text>
      </View>

      <OtpInput
        value={code}
        onChange={value => {
          setCode(value);
          setError(null);
        }}
        length={6}
        onComplete={verify}
        disabled={loading}
      />

      {error ? (
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
      ) : null}

      {loading ? (
        <View style={styles.loadingRow} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" />
          <Text style={{color: theme.colors.onSurfaceVariant}}>Vérification en cours…</Text>
        </View>
      ) : null}

      <Pressable
        onPress={resend}
        disabled={resendIn > 0 || loading}
        style={styles.resendRow}
      >
        <Text style={[styles.resendText, {color: theme.colors.onSurfaceVariant}]}>
          {resendIn > 0
            ? `Renvoyer le code dans ${resendIn}s`
            : 'Renvoyer le code'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(128,128,128,0.08)',
    marginBottom: spacing.lg,
  },
  emailText: {fontWeight: '600', fontSize: 13},
  errorText: {fontSize: 12, marginTop: spacing.sm, textAlign: 'center'},
  loadingRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.md},
  resendRow: {alignItems: 'center', marginTop: spacing.lg},
  resendText: {fontSize: 13, fontWeight: '600'},
  successWrap: {alignItems: 'center', paddingVertical: spacing.xl},
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  successTitle: {fontSize: 20, fontWeight: '800', marginBottom: spacing.xs},
  successSub: {fontSize: 13},
});