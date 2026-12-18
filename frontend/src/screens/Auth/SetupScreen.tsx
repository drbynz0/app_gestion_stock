import React, {useState} from 'react';
import {View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform} from 'react-native';
import {Text, TextInput, Button, HelperText, Surface, Icon, useTheme} from 'react-native-paper';
import {useBrandingStore} from '@store/brandingStore';
import {appConfig} from '@config/appConfig';
import {spacing} from '@theme/theme';

/**
 * Écran affiché une seule fois, au tout premier lancement de l'app sur un
 * appareil : la personne qui déploie l'app pour SA société renseigne
 * l'URL de son backend et l'identité visuelle (nom, couleur). Ensuite
 * l'app se comporte comme une app dédiée à cette société.
 *
 * Pour livrer un build figé par client (sans passer par cet écran),
 * mettre appConfig.isFixedDeployment = true et pré-remplir les valeurs
 * par défaut dans DEFAULT_BRANDING.
 */
export function SetupScreen() {
  const setBranding = useBrandingStore(s => s.setBranding);
  const markConfigured = useBrandingStore(s => s.markConfigured);
  const theme = useTheme();

  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleContinue = () => {
    setError(null);
    if (!companyName.trim()) {
      setError('Le nom de la société est requis.');
      return;
    }
    if (!appConfig.defaultApiBaseUrl) {
      setError("L'URL de l'API n'est pas configurée dans le fichier .env.");
      return;
    }

    setBranding({companyName: companyName.trim()});
    markConfigured();
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.brandMark, {backgroundColor: theme.colors.primary}]}>
          <Icon source="warehouse" size={34} color="#FFFFFF" />
        </View>
        <Surface style={[styles.card, {backgroundColor: theme.colors.surface}]} elevation={0}>
          <Text variant="labelLarge" style={[styles.eyebrow, {color: theme.colors.primary}]}>PREMIÈRE CONFIGURATION</Text>
          <Text variant="headlineSmall" style={styles.title}>
            Préparez votre espace
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>Personnalisez votre espace de travail pour commencer à gérer votre stock.</Text>

          <TextInput
            mode="outlined"
            label="Nom de la société"
            value={companyName}
            onChangeText={setCompanyName}
            style={styles.input}
          />
          {error ? <HelperText type="error">{error}</HelperText> : null}

          <Button mode="contained" onPress={handleContinue} style={styles.button}>
            Continuer
          </Button>
          <Text variant="bodySmall" style={styles.footnote}>
            La connexion serveur est définie par la configuration de l'application.
          </Text>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flexGrow: 1, justifyContent: 'center', padding: spacing.lg},
  brandMark: {width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: spacing.md},
  card: {padding: spacing.lg, borderRadius: 16},
  eyebrow: {fontWeight: '700', letterSpacing: 1, marginBottom: spacing.sm},
  title: {fontWeight: '700', marginBottom: spacing.xs},
  subtitle: {opacity: 0.6, marginBottom: spacing.lg},
  input: {marginBottom: spacing.md},
  button: {marginTop: spacing.sm, borderRadius: 8},
  footnote: {marginTop: spacing.md, opacity: 0.5, textAlign: 'center'},
});
