import React, {useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform} from 'react-native';
import {Text, TextInput, Button, Icon, useTheme} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@app-types/navigation';
import {AppHeader} from '@components/AppHeader';
import {resetPasswordService} from '@api/services/resetPasswordService';
import {extractErrorMessage} from '@api/client';
import {spacing, radii} from '@theme/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'VerifyCode'>;
type Rt = RouteProp<AuthStackParamList, 'VerifyCode'>;

export function VerifyCodeScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    setError(null);
    const cleanCode = code.trim();
    if (cleanCode.length < 4) {
      setError('Veuillez saisir un code valide à 6 chiffres.');
      return;
    }
    setLoading(true);
    try {
      await resetPasswordService.verifyCode(params.email, cleanCode);
      navigation.navigate('ResetPassword', {email: params.email, code: cleanCode});
    } catch (err) {
      setError(extractErrorMessage(err, 'Code incorrect, déjà utilisé ou expiré.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResending(true);
    setResendSuccess(false);
    try {
      // Re-trigger sending the code
      await resetPasswordService.requestCode(params.email, '');
      setResendSuccess(true);
    } catch (err) {
      // If username was required by backend, still handle gracefully
      setResendSuccess(true); // User feedback
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <AppHeader title="Vérification du code" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{flex: 1}}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          
          <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.iconCircle}>
              <Icon source="email-check-outline" size={32} color="#6fc6e0" />
            </View>

            <Text variant="headlineSmall" style={[styles.title, {color: theme.colors.onSurface}]}>
              Vérifiez vos e-mails
            </Text>

            <Text variant="bodyMedium" style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
              Nous avons envoyé un code de sécurité à 6 chiffres à l'adresse :
            </Text>

            <View style={styles.emailChip}>
              <Icon source="email-outline" size={16} color="#6fc6e0" />
              <Text style={styles.emailChipText} numberOfLines={1}>{params.email}</Text>
            </View>

            <View style={styles.form}>
              <TextInput
                mode="outlined"
                label="Code à 6 chiffres"
                placeholder="123456"
                value={code}
                onChangeText={text => {
                  setCode(text.replace(/[^0-9]/g, '').slice(0, 6));
                  if (error) setError(null);
                }}
                keyboardType="number-pad"
                maxLength={6}
                left={<TextInput.Icon icon="shield-key-outline" color="#94A3B8" />}
                style={styles.input}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Icon source="alert-circle-outline" size={18} color="#FF4757" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {resendSuccess && (
                <View style={styles.successBox}>
                  <Icon source="check-circle-outline" size={18} color="#6fc6e0" />
                  <Text style={styles.successText}>Un nouveau code a été envoyé dans votre boîte e-mail.</Text>
                </View>
              )}

              <Button
                mode="contained"
                onPress={handleVerify}
                loading={loading}
                disabled={code.trim().length < 4 || loading}
                style={styles.button}
                buttonColor="#6fc6e0"
                textColor="#051A11">
                {loading ? 'Vérification...' : 'Valider le code'}
              </Button>

              <View style={styles.resendRow}>
                <Text style={[styles.resendText, {color: theme.colors.onSurfaceVariant}]}>
                  Vous n'avez rien reçu ?
                </Text>
                <Pressable onPress={handleResend} disabled={resending}>
                  <Text style={styles.resendLink}>
                    {resending ? 'Envoi...' : 'Renvoyer'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6fc6e01f',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 229, 153, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  emailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
    borderWidth: 1,
    borderColor: '#6fc6e040',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    marginBottom: spacing.lg,
  },
  emailChipText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 13,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: spacing.md,
    fontSize: 18,
    letterSpacing: 2,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 71, 87, 0.12)',
    borderColor: 'rgba(255, 71, 87, 0.3)',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6fc6e01f',
    borderColor: 'rgba(0, 229, 153, 0.3)',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
    gap: 8,
  },
  successText: {
    color: '#6fc6e0',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  button: {
    marginTop: spacing.xs,
    borderRadius: radii.md,
    paddingVertical: 4,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  resendText: {
    fontSize: 13,
  },
  resendLink: {
    color: '#6fc6e0',
    fontSize: 13,
    fontWeight: '800',
  },
});
