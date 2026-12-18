import React, {useState} from 'react';
import {View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform} from 'react-native';
import {Text, TextInput, Button, Icon, useTheme} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp, CommonActions} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@app-types/navigation';
import {AppHeader} from '@components/AppHeader';
import {resetPasswordService} from '@api/services/resetPasswordService';
import {extractErrorMessage} from '@api/client';
import {spacing, radii} from '@theme/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ResetPassword'>;
type Rt = RouteProp<AuthStackParamList, 'ResetPassword'>;

export function ResetPasswordScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    setError(null);
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      await resetPasswordService.confirmNewPassword(params.email, password);
      setSuccess(true);
      setTimeout(() => {
        navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'Login'}]}));
      }, 1500);
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de réinitialiser le mot de passe.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <AppHeader title="Nouveau mot de passe" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{flex: 1}}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.iconCircle}>
              <Icon source="shield-lock-outline" size={32} color="#6fc6e0" />
            </View>

            <Text variant="headlineSmall" style={[styles.title, {color: theme.colors.onSurface}]}>
              Définir un nouveau mot de passe
            </Text>

            <Text variant="bodyMedium" style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
              Choisissez un mot de passe robuste d'au moins 8 caractères pour sécuriser votre compte.
            </Text>

            <View style={styles.form}>
              <TextInput
                mode="outlined"
                label="Nouveau mot de passe"
                placeholder="Au moins 8 caractères"
                value={password}
                onChangeText={text => {
                  setPassword(text);
                  if (error) setError(null);
                }}
                secureTextEntry={!showPassword}
                left={<TextInput.Icon icon="lock-outline" color="#94A3B8" />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off' : 'eye'}
                    color="#94A3B8"
                    onPress={() => setShowPassword(s => !s)}
                  />
                }
                style={styles.input}
              />

              <TextInput
                mode="outlined"
                label="Confirmer le mot de passe"
                placeholder="Retapez votre mot de passe"
                value={confirm}
                onChangeText={text => {
                  setConfirm(text);
                  if (error) setError(null);
                }}
                secureTextEntry={!showConfirm}
                left={<TextInput.Icon icon="lock-check-outline" color="#94A3B8" />}
                right={
                  <TextInput.Icon
                    icon={showConfirm ? 'eye-off' : 'eye'}
                    color="#94A3B8"
                    onPress={() => setShowConfirm(s => !s)}
                  />
                }
                style={styles.input}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Icon source="alert-circle-outline" size={18} color="#FF4757" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {success && (
                <View style={styles.successBox}>
                  <Icon source="check-circle-outline" size={18} color="#6fc6e0" />
                  <Text style={styles.successText}>Mot de passe réinitialisé ! Redirection vers la connexion...</Text>
                </View>
              )}

              <Button
                mode="contained"
                onPress={handleReset}
                loading={loading}
                disabled={loading || success || password.length < 8}
                style={styles.button}
                buttonColor="#6fc6e0"
                textColor="#051A11"
                icon="shield-check">
                {loading ? 'Mise à jour...' : success ? 'Mot de passe modifié' : 'Réinitialiser le mot de passe'}
              </Button>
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
    marginBottom: spacing.lg,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: spacing.md,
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
});
