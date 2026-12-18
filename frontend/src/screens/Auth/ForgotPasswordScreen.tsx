import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, HelperText, Icon, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@app-types/navigation';
import { AppHeader } from '@components/AppHeader';
import { resetPasswordService } from '@api/services/resetPasswordService';
import { extractErrorMessage } from '@api/client';
import { spacing, radii } from '@theme/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    setError(null);
    const cleanUser = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanUser) {
      setError("Le nom d'utilisateur est requis.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    setLoading(true);
    try {
      await resetPasswordService.requestCode(cleanEmail, cleanUser);
      navigation.navigate('VerifyCode', { email: cleanEmail });
    } catch (err) {
      setError(extractErrorMessage(err, "Aucun compte correspondant trouvé ou erreur d'envoi."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled">

          {/* Header Card */}
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
            <View style={styles.iconCircle}>
              <Icon source="lock-reset" size={32} color="#6fc6e0" />
            </View>

            <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
              Mot de passe oublié ?
            </Text>
            <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Entrez votre identifiant et votre e-mail. Nous vous enverrons immédiatement un code sécurisé à 6 chiffres.
            </Text>

            {/* Inputs */}
            <View style={styles.form}>
              <TextInput
                mode="outlined"
                label="Nom d'utilisateur"
                placeholder="Ex: admin_pro"
                value={username}
                onChangeText={text => {
                  setUsername(text);
                  if (error) setError(null);
                }}
                autoCapitalize="none"
                left={<TextInput.Icon icon="account-outline" color="#94A3B8" />}
                style={styles.input}
              />

              <TextInput
                mode="outlined"
                label="Adresse e-mail"
                placeholder="Ex: contact@entreprise.com"
                value={email}
                onChangeText={text => {
                  setEmail(text);
                  if (error) setError(null);
                }}
                autoCapitalize="none"
                keyboardType="email-address"
                left={<TextInput.Icon icon="email-outline" color="#94A3B8" />}
                style={styles.input}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Icon source="alert-circle-outline" size={18} color="#FF4757" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                mode="contained"
                onPress={handleSend}
                loading={loading}
                disabled={loading}
                style={styles.button}
                buttonColor="#6fc6e0"
                textColor="#051A11"
                icon="send-outline">
                {loading ? 'Envoi en cours...' : 'Recevoir le code'}
              </Button>
            </View>
          </View>

          {/* Back to Login */}
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.backLink, pressed && { opacity: 0.7 }]}>
            <Icon source="arrow-left" size={16} color="#6fc6e0" />
            <Text style={styles.backLinkText}>Retour à la connexion</Text>
          </Pressable>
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
    paddingHorizontal: spacing.sm,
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
  button: {
    marginTop: spacing.xs,
    borderRadius: radii.md,
    paddingVertical: 4,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.xl,
    padding: spacing.sm,
  },
  backLinkText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 14,
  },
});
