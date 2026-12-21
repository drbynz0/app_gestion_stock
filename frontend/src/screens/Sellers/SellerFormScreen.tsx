import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View, Pressable} from 'react-native';
import {Button, HelperText, Surface, Text, TextInput, useTheme, Icon} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {SellersStackParamList} from '@app-types/navigation';
import {UserType} from '@app-types/models';
import {sellerService} from '@api/services/sellerService';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {ModernHeader} from '@components/ModernHeader';
import {LoadingScreen} from '@components/LoadingScreen';
import {CountryPhoneInput} from '@components/CountryPhoneInput';
import {radii, spacing} from '@theme/theme';

type Route = RouteProp<SellersStackParamList, 'SellerForm'>;
type Nav = NativeStackNavigationProp<SellersStackParamList, 'SellerForm'>;

export function SellerFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const theme = useTheme();
  const editing = !!route.params?.sellerId;

  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserType>('SELLER');
  const [isPrimary, setIsPrimary] = useState(false);

  const load = useCallback(async () => {
    if (!route.params?.sellerId) return;
    try {
      const m = (await sellerService.list()).find(x => x.id === route.params.sellerId);
      if (m) {
        setUsername(m.username);
        setFirstName(m.first_name || '');
        setLastName(m.last_name || '');
        setEmail(m.email || '');
        setPhone(m.phone || '');
        setRole(m.user_type === 'ADMIN' ? 'ADMIN' : 'SELLER');
        setIsPrimary(!!m.is_primary_admin);
      }
    } finally {
      setLoading(false);
    }
  }, [route.params?.sellerId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const save = async () => {
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) {
      setError("Le nom d'utilisateur est requis.");
      return;
    }
    if (!/^[a-z0-9@_]+$/.test(cleanUsername)) {
      setError("Le nom d'utilisateur ne doit comporter que des minuscules, chiffres, @ et _ (sans majuscules ni espaces).");
      return;
    }
    if (!email.trim() || !phone.trim()) {
      setError("L'adresse e-mail et le numéro de téléphone sont obligatoires pour la sécurité.");
      return;
    }
    if (!editing && !password.trim()) {
      setError('Le mot de passe initial est requis.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload: any = {
        username: cleanUsername,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        user_type: role,
        ...(password.trim() ? {password: password.trim()} : {}),
      };

      if (editing) {
        await sellerService.update(route.params.sellerId!, payload);
      } else {
        await sellerService.create(payload);
      }
      notifySuccess(editing ? 'Vendeur modifié avec succès !' : 'Vendeur créé avec succès !');
      navigation.goBack();
    } catch (e) {
      setError(extractErrorMessage(e, 'Enregistrement impossible.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement du membre..." />;

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        showBack
        onBack={() => navigation.goBack()}
        title={editing ? 'Modifier le membre' : 'Ajouter un membre'}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>
          {editing ? 'Modifier le collaborateur' : 'Nouveau collaborateur'}
        </Text>
        <Text style={{color: theme.colors.onSurfaceVariant, marginBottom: spacing.lg}}>
          {editing
            ? 'Mettez à jour son rôle et ses coordonnées d’accès.'
            : 'Configurez les accès d’un nouvel administrateur ou vendeur.'}
        </Text>

        {/* Sélection du rôle */}
        <Surface style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Rôle & Responsabilités
          </Text>

          <View style={styles.rolesRow}>
            {/* Option Vendeur */}
            <Pressable
              disabled={isPrimary}
              onPress={() => setRole('SELLER')}
              style={[
                styles.roleOption,
                role === 'SELLER' && styles.roleOptionSelected,
                {borderColor: role === 'SELLER' ? '#6fc6e0' : theme.colors.outline},
              ]}>
              <View style={[styles.roleIcon, {backgroundColor: 'rgba(0, 210, 255, 0.12)'}]}>
                <Icon source="account-tie-outline" size={24} color="#00D2FF" />
              </View>
              <Text style={styles.roleName}>Vendeur</Text>
              <Text style={styles.roleDesc}>
                Accès aux modules délégués (ventes, commandes, stock)
              </Text>
              {role === 'SELLER' && (
                <View style={styles.checkPill}>
                  <Icon source="check" size={14} color="#051A11" />
                </View>
              )}
            </Pressable>

            {/* Option Administrateur */}
            <Pressable
              disabled={isPrimary}
              onPress={() => setRole('ADMIN')}
              style={[
                styles.roleOption,
                role === 'ADMIN' && styles.roleOptionSelected,
                {borderColor: role === 'ADMIN' ? '#6fc6e0' : theme.colors.outline},
              ]}>
              <View style={[styles.roleIcon, {backgroundColor: '#6fc6e01f'}]}>
                <Icon source="shield-account" size={24} color="#6fc6e0" />
              </View>
              <Text style={styles.roleName}>Administrateur</Text>
              <Text style={styles.roleDesc}>
                Tous les droits opérationnels (sauf modification/suppression de l'entreprise)
              </Text>
              {role === 'ADMIN' && (
                <View style={styles.checkPill}>
                  <Icon source="check" size={14} color="#051A11" />
                </View>
              )}
            </Pressable>
          </View>
        </Surface>

        {/* Identité du compte */}
        <Surface style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Identité du compte
          </Text>

          <View style={styles.row}>
            <TextInput
              mode="outlined"
              label="Prénom"
              value={firstName}
              onChangeText={setFirstName}
              style={styles.half}
            />
            <TextInput
              mode="outlined"
              label="Nom"
              value={lastName}
              onChangeText={setLastName}
              style={styles.half}
            />
          </View>

          <TextInput
            mode="outlined"
            label="Nom d’utilisateur unique *"
            value={username}
            onChangeText={val => setUsername(val.toLowerCase().replace(/[^a-z0-9@_]/g, ''))}
            autoCapitalize="none"
            disabled={editing}
            style={styles.input}
          />
          <Text style={styles.hint}>
            {editing
              ? 'L’identifiant unique @username ne peut plus être modifié.'
              : 'Uniquement lettres minuscules, chiffres, @ et _ (sans majuscules).'}
          </Text>

          <TextInput
            mode="outlined"
            label="Adresse e-mail (obligatoire) *"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <CountryPhoneInput
            value={phone}
            onChangeText={setPhone}
            label="Numéro de téléphone"
            required
          />
        </Surface>

        {/* Accès sécurisé */}
        <Surface style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
          <Text variant="titleMedium" style={styles.cardTitle}>
            {editing ? 'Sécurité du compte' : 'Mot de passe d’accès'}
          </Text>

          <TextInput
            mode="outlined"
            label={editing ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe initial *'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
          />
          <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12}}>
            {editing
              ? 'Laissez vide pour conserver le mot de passe actuel.'
              : 'Le collaborateur utilisera ces identifiants pour se connecter à votre espace.'}
          </Text>
        </Surface>

        {error ? <HelperText type="error" visible style={{color: '#FF4757', marginBottom: spacing.sm}}>{error}</HelperText> : null}

        <Button
          mode="contained"
          icon="content-save-outline"
          onPress={save}
          loading={saving}
          buttonColor="#6fc6e0"
          textColor="#051A11"
          contentStyle={styles.save}>
          {editing ? 'Enregistrer les modifications' : 'Créer le collaborateur'}
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  content: {padding: spacing.md, paddingBottom: spacing.xl},
  title: {fontWeight: '900'},
  card: {borderRadius: radii.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md},
  cardTitle: {fontWeight: '800', marginBottom: spacing.md},
  rolesRow: {flexDirection: 'row', gap: 10},
  roleOption: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    position: 'relative',
  },
  roleOptionSelected: {
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
  },
  roleIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  roleName: {
    fontWeight: '800',
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  roleDesc: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    lineHeight: 15,
  },
  checkPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#6fc6e0',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {flexDirection: 'row', gap: 8},
  half: {flex: 1, marginBottom: spacing.sm},
  input: {marginBottom: spacing.xs},
  hint: {color: 'rgba(255, 255, 255, 0.4)', fontSize: 11, marginBottom: spacing.sm, paddingHorizontal: 4},
  save: {minHeight: 52},
});
