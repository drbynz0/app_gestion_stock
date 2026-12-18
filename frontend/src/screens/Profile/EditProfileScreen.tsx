import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  Icon,
  useTheme,
  Button,
  TextInput,
  Snackbar,
  HelperText,
} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ProfileStackParamList} from '@app-types/navigation';
import {useAuthStore} from '@store/authStore';
import {apiClient, extractErrorMessage} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {CountryPhoneInput} from '@components/CountryPhoneInput';
import {spacing, radii, shadows} from '@theme/theme';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfile'>;

export function EditProfileScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const user = useAuthStore(s => s.user);
  const refreshProfile = useAuthStore(s => s.refreshProfile);

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Vérification de l'email
  const [initialEmail] = useState(user?.email || '');
  const [emailCode, setEmailCode] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailVerifying, setEmailVerifying] = useState(false);
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(!!user?.email_verified);

  // Vérification du téléphone
  const [initialPhone] = useState(user?.phone || '');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneSending, setPhoneSending] = useState(false);
  const [phoneVerifying, setPhoneVerifying] = useState(false);
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(!!user?.phone_verified);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || 'U';

  const roleLabel = user?.is_primary_admin
    ? 'Admin Principal (Créateur)'
    : user?.user_type === 'ADMIN'
    ? 'Administrateur'
    : 'Vendeur';

  // Si l'utilisateur modifie l'email
  useEffect(() => {
    if (email.trim().toLowerCase() !== initialEmail.trim().toLowerCase()) {
      setEmailVerified(false);
      setEmailCodeSent(false);
      setEmailCode('');
    } else {
      setEmailVerified(!!user?.email_verified);
    }
  }, [email, initialEmail, user?.email_verified]);

  // Si l'utilisateur modifie le téléphone
  useEffect(() => {
    if (phone.trim() !== initialPhone.trim()) {
      setPhoneVerified(false);
      setPhoneCodeSent(false);
      setPhoneCode('');
    } else {
      setPhoneVerified(!!user?.phone_verified);
    }
  }, [phone, initialPhone, user?.phone_verified]);

  const handleSendEmailCode = async () => {
    if (!email.trim()) {
      setErrorMsg("Veuillez renseigner une adresse e-mail valide.");
      return;
    }
    setEmailSending(true);
    setErrorMsg('');
    try {
      await apiClient.post(ENDPOINTS.securitySendCode, {
        target: email.trim().toLowerCase(),
        type: 'EMAIL',
      });
      setEmailCodeSent(true);
      setSnackbarMessage(`Code de sécurité envoyé à ${email.trim()}`);
      setSnackbarVisible(true);
    } catch (e) {
      setErrorMsg(extractErrorMessage(e, "Échec de l'envoi du code par email. Vérifiez l'adresse."));
    } finally {
      setEmailSending(false);
    }
  };

  const handleVerifyEmailCode = async () => {
    if (!emailCode.trim()) {
      setErrorMsg('Veuillez saisir le code à 6 chiffres reçu.');
      return;
    }
    setEmailVerifying(true);
    setErrorMsg('');
    try {
      await apiClient.post(ENDPOINTS.securityVerifyCode, {
        target: email.trim().toLowerCase(),
        code: emailCode.trim(),
        type: 'EMAIL',
      });
      setEmailVerified(true);
      setEmailCodeSent(false);
      setSnackbarMessage('Adresse e-mail validée avec succès.');
      setSnackbarVisible(true);
    } catch (e) {
      setErrorMsg(extractErrorMessage(e, 'Code de vérification invalide ou expiré.'));
    } finally {
      setEmailVerifying(false);
    }
  };

  const handleSendPhoneCode = async () => {
    if (!phone.trim()) {
      setErrorMsg('Veuillez renseigner un numéro de téléphone.');
      return;
    }
    setPhoneSending(true);
    setErrorMsg('');
    try {
      const res = await apiClient.post<any>(ENDPOINTS.securitySendCode, {
        target: phone.trim(),
        type: 'SMS',
        email: email.trim(),
      });
      setPhoneCodeSent(true);
      const hint = res.data?.dev_code ? ` (Code test: ${res.data.dev_code})` : '';
      setSnackbarMessage(`Code envoyé à ${phone.trim()}${hint}`);
      setSnackbarVisible(true);
    } catch (e) {
      setErrorMsg(extractErrorMessage(e, "Échec de l'envoi du code SMS."));
    } finally {
      setPhoneSending(false);
    }
  };

  const handleVerifyPhoneCode = async () => {
    if (!phoneCode.trim()) {
      setErrorMsg('Veuillez saisir le code à 6 chiffres.');
      return;
    }
    setPhoneVerifying(true);
    setErrorMsg('');
    try {
      await apiClient.post(ENDPOINTS.securityVerifyCode, {
        target: phone.trim(),
        code: phoneCode.trim(),
        type: 'SMS',
      });
      setPhoneVerified(true);
      setPhoneCodeSent(false);
      setSnackbarMessage('Numéro de téléphone validé.');
      setSnackbarVisible(true);
    } catch (e) {
      setErrorMsg(extractErrorMessage(e, 'Code SMS invalide ou expiré.'));
    } finally {
      setPhoneVerifying(false);
    }
  };

  const handleSaveProfile = async () => {
    setErrorMsg('');

    // Vérifier si l'email a été modifié sans validation
    if (email.trim().toLowerCase() !== initialEmail.trim().toLowerCase() && !emailVerified) {
      setErrorMsg('Veuillez valider votre nouvelle adresse e-mail avec le code à 6 chiffres avant d’enregistrer.');
      return;
    }

    // Vérifier si le téléphone a été modifié sans validation
    if (phone.trim() !== initialPhone.trim() && !phoneVerified) {
      setErrorMsg('Veuillez valider votre nouveau numéro de téléphone avec le code à 6 chiffres avant d’enregistrer.');
      return;
    }

    setSaving(true);
    try {
      await apiClient.patch(ENDPOINTS.profile, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
      });

      await refreshProfile();
      setSnackbarMessage('Votre profil a été mis à jour avec succès.');
      setSnackbarVisible(true);

      setTimeout(() => {
        navigation.goBack();
      }, 700);
    } catch (e) {
      setErrorMsg(extractErrorMessage(e, 'Échec de la mise à jour du profil.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      
      {/* Top Header Bar */}
      <View style={[styles.headerBar, {backgroundColor: theme.colors.background, borderColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Icon source="arrow-left" size={22} color={theme.colors.onSurface} />
        </Pressable>
        <View style={{flex: 1, marginLeft: 12}}>
          <Text variant="titleMedium" style={[styles.headerTitle, {color: theme.colors.onSurface}]}>
            Modifier mon profil
          </Text>
          <Text style={[styles.headerSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            Informations personnelles et coordonnées
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Avatar & Role Header Card */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, {backgroundColor: theme.colors.primary}]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{flex: 1, marginLeft: 16}}>
              <Text style={[styles.displayName, {color: theme.colors.onSurface}]}>
                {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
              </Text>
              <View style={[styles.roleBadge, {backgroundColor: '#6fc6e01f'}]}>
                <Icon source="shield-account" size={14} color="#6fc6e0" />
                <Text style={styles.roleBadgeText}>{roleLabel}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Identifiant Compte (Strictement verrouillé) */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconWrap, {backgroundColor: 'rgba(99, 102, 241, 0.12)'}]}>
              <Icon source="identifier" size={20} color="#6366F1" />
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Identifiant du compte
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Nom d'utilisateur permanent
              </Text>
            </View>
            <View style={styles.lockedBadge}>
              <Icon source="lock" size={14} color="#94A3B8" />
              <Text style={styles.lockedBadgeText}>Verrouillé</Text>
            </View>
          </View>

          <TextInput
            mode="outlined"
            label="Nom d'utilisateur"
            value={`@${user?.username || ''}`}
            editable={false}
            left={<TextInput.Icon icon="at" />}
            style={[styles.input, {backgroundColor: theme.colors.elevation.level1}]}
            outlineStyle={{borderColor: theme.colors.outline}}
          />
          <HelperText type="info" visible style={{color: theme.colors.onSurfaceVariant}}>
            L'identifiant est défini lors de la création et ne peut pas être modifié pour garantir l'intégrité des audits.
          </HelperText>
        </View>

        {/* Informations Personnelles */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconWrap, {backgroundColor: 'rgba(0, 210, 255, 0.12)'}]}>
              <Icon source="account-details-outline" size={20} color="#00D2FF" />
            </View>
            <View>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Identité
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Prénom et nom de famille
              </Text>
            </View>
          </View>

          <View style={styles.rowInputs}>
            <TextInput
              mode="outlined"
              label="Prénom"
              value={firstName}
              onChangeText={setFirstName}
              style={[styles.input, styles.halfInput, {backgroundColor: theme.colors.surface}]}
              outlineStyle={{borderColor: theme.colors.outline}}
            />
            <TextInput
              mode="outlined"
              label="Nom"
              value={lastName}
              onChangeText={setLastName}
              style={[styles.input, styles.halfInput, {backgroundColor: theme.colors.surface}]}
              outlineStyle={{borderColor: theme.colors.outline}}
            />
          </View>
        </View>

        {/* Coordonnées & Sécurité Email / Téléphone */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconWrap, {backgroundColor: '#6fc6e01f'}]}>
              <Icon source="shield-check-outline" size={20} color="#6fc6e0" />
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Contacts & Sécurité
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Validation requise lors de toute modification
              </Text>
            </View>
          </View>

          {/* Section Email */}
          <Text style={[styles.sectionLabel, {color: theme.colors.onSurface}]}>
            Adresse e-mail
          </Text>
          <View style={styles.inputWithAction}>
            <TextInput
              mode="outlined"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="ex: contact@entreprise.com"
              left={<TextInput.Icon icon="email-outline" />}
              right={
                emailVerified ? (
                  <TextInput.Icon icon="check-circle" color="#6fc6e0" />
                ) : (
                  <TextInput.Icon icon="alert-circle-outline" color="#FFA502" />
                )
              }
              style={[styles.input, {flex: 1, backgroundColor: theme.colors.surface}]}
              outlineStyle={{borderColor: theme.colors.outline}}
            />
            {!emailVerified && (
              <Button
                mode="contained-tonal"
                onPress={handleSendEmailCode}
                loading={emailSending}
                disabled={emailSending}
                style={styles.actionBtn}>
                Vérifier
              </Button>
            )}
          </View>

          {emailCodeSent && !emailVerified && (
            <View style={[styles.verifyBox, {backgroundColor: theme.colors.elevation.level1, borderColor: theme.colors.outline}]}>
              <Text style={[styles.verifyBoxText, {color: theme.colors.onSurface}]}>
                Saisissez le code à 6 chiffres envoyé à <Text style={{fontWeight: '700'}}>{email}</Text> :
              </Text>
              <View style={styles.rowCode}>
                <TextInput
                  mode="outlined"
                  placeholder="000000"
                  value={emailCode}
                  onChangeText={setEmailCode}
                  keyboardType="numeric"
                  maxLength={6}
                  style={[styles.inputCode, {backgroundColor: theme.colors.surface}]}
                  outlineStyle={{borderColor: theme.colors.primary}}
                />
                <Button
                  mode="contained"
                  onPress={handleVerifyEmailCode}
                  loading={emailVerifying}
                  disabled={emailVerifying}
                  style={styles.verifyBtn}>
                  Valider
                </Button>
              </View>
            </View>
          )}

          <View style={[styles.divider, {backgroundColor: theme.colors.outline, marginVertical: spacing.md}]} />

          {/* Section Téléphone avec Sélecteur Mondial de Pays */}
          <View style={{marginBottom: spacing.xs}}>
            <CountryPhoneInput
              value={phone}
              onChangeText={setPhone}
              label="Numéro de téléphone"
            />
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                <Icon
                  source={phoneVerified ? "check-circle" : "alert-circle-outline"}
                  size={16}
                  color={phoneVerified ? "#6fc6e0" : "#FFA502"}
                />
                <Text style={{fontSize: 12, color: phoneVerified ? "#6fc6e0" : "#FFA502", fontWeight: '600'}}>
                  {phoneVerified ? "Numéro vérifié" : "Numéro non vérifié"}
                </Text>
              </View>
              {!phoneVerified && (
                <Button
                  mode="contained-tonal"
                  compact
                  onPress={handleSendPhoneCode}
                  loading={phoneSending}
                  disabled={phoneSending || !phone.trim()}
                  style={styles.actionBtn}>
                  Vérifier par SMS
                </Button>
              )}
            </View>
          </View>

          {phoneCodeSent && !phoneVerified && (
            <View style={[styles.verifyBox, {backgroundColor: theme.colors.elevation.level1, borderColor: theme.colors.outline}]}>
              <Text style={[styles.verifyBoxText, {color: theme.colors.onSurface}]}>
                Saisissez le code à 6 chiffres reçu par SMS :
              </Text>
              <View style={styles.rowCode}>
                <TextInput
                  mode="outlined"
                  placeholder="000000"
                  value={phoneCode}
                  onChangeText={setPhoneCode}
                  keyboardType="numeric"
                  maxLength={6}
                  style={[styles.inputCode, {backgroundColor: theme.colors.surface}]}
                  outlineStyle={{borderColor: theme.colors.primary}}
                />
                <Button
                  mode="contained"
                  onPress={handleVerifyPhoneCode}
                  loading={phoneVerifying}
                  disabled={phoneVerifying}
                  style={styles.verifyBtn}>
                  Valider
                </Button>
              </View>
            </View>
          )}
        </View>

        {/* Message d'erreur éventuel */}
        {!!errorMsg && (
          <View style={styles.errorContainer}>
            <Icon source="alert-circle" size={18} color="#FF4757" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Bouton d'enregistrement */}
        <Button
          mode="contained"
          onPress={handleSaveProfile}
          loading={saving}
          disabled={saving}
          icon="content-save-check"
          style={styles.saveButton}
          contentStyle={{height: 50}}>
          Enregistrer les modifications
        </Button>
      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        theme={{colors: {inverseOnSurface: '#FFFFFF'}}}>
        {snackbarMessage}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create<any>({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontWeight: '800',
    fontSize: 18,
  },
  headerSubtitle: {
    fontSize: 12,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: spacing.md,
  },
  card: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    ...shadows.card,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#020617',
    fontSize: 22,
    fontWeight: '900',
  },
  displayName: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  roleBadgeText: {
    color: '#6fc6e0',
    fontSize: 12,
    fontWeight: '700',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 12,
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  lockedBadgeText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  input: {
    borderRadius: radii.md,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputWithAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionBtn: {
    height: 48,
    justifyContent: 'center',
  },
  verifyBox: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  verifyBoxText: {
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  rowCode: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  inputCode: {
    width: 130,
    letterSpacing: 4,
    fontWeight: '900',
  },
  verifyBtn: {
    height: 48,
    justifyContent: 'center',
  },
  divider: {
    height: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: 'rgba(255, 71, 87, 0.12)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.3)',
  },
  errorText: {
    color: '#FF4757',
    fontSize: 13,
    flex: 1,
  },
  saveButton: {
    marginTop: spacing.sm,
    borderRadius: radii.md,
  },
});
