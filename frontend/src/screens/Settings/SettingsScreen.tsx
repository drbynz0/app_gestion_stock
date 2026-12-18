import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Switch,
  Pressable,
  Image,
  Platform,
} from 'react-native';
import {
  Text,
  Icon,
  useTheme,
  Portal,
  Dialog,
  Button,
  TextInput,
  Snackbar,
} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {PinLockModal} from '@components/PinLockModal';
import {AppWalkthroughModal} from '@components/AppWalkthroughModal';
import {useBrandingStore} from '@store/brandingStore';
import {useAppearanceStore} from '@store/appearanceStore';
import {useAuthStore} from '@store/authStore';
import {apiClient, extractErrorMessage} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {secureStorage} from '@utils/secureStorage';
import {spacing, radii, shadows} from '@theme/theme';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {appConfig} from '@config/appConfig';

type Nav = DrawerNavigationProp<DrawerParamList, 'Settings'>;

const COLOR_PRESETS = [
  {label: 'Émeraude Néon', color: '#6fc6e0'},
  {label: 'Cyan Électrique', color: '#00D2FF'},
  {label: 'Indigo SaaS', color: '#6366F1'},
  {label: 'Ambre Solaire', color: '#FFA502'},
  {label: 'Rose Néon', color: '#FB7185'},
];
const CURRENCIES = [
  {code: 'MAD', label: 'Dirham marocain', symbol: 'DH'},
  {code: 'EUR', label: 'Euro', symbol: '€'},
  {code: 'USD', label: 'Dollar américain', symbol: '$'},
  {code: 'XOF', label: 'Franc CFA BCEAO', symbol: 'CFA'},
  {code: 'XAF', label: 'Franc CFA BEAC', symbol: 'FCFA'},
  {code: 'GBP', label: 'Livre sterling', symbol: '£'},
] as const;

export function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const branding = useBrandingStore(s => s.branding);
  const setBranding = useBrandingStore(s => s.setBranding);
  const darkMode = useAppearanceStore(s => s.darkMode);
  const setDarkMode = useAppearanceStore(s => s.setDarkMode);
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const refreshProfile = useAuthStore(s => s.refreshProfile);

  const isPrimaryAdmin = Boolean(
    user?.is_primary_admin || 
    (String(user?.user_type || '').toUpperCase() === 'ADMIN' && (user as any)?.company_created_by_id === user?.id)
  );
  const isAdmin = String(user?.user_type || '').toUpperCase() === 'ADMIN' || isPrimaryAdmin;

  // Dialog Espace Entreprise
  const [companyDialogVisible, setCompanyDialogVisible] = useState(false);
  const [companyNameInput, setCompanyNameInput] = useState(branding.companyName || '');
  const [appNameInput, setAppNameInput] = useState(branding.appName || appConfig.defaultAppName);
  const [logoUriInput, setLogoUriInput] = useState<string | null>(branding.logoUri || null);
  const [primaryColorInput, setPrimaryColorInput] = useState(branding.primaryColor || '#6fc6e0');
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [currencyDialogVisible, setCurrencyDialogVisible] = useState(false);
  const [savingCurrency, setSavingCurrency] = useState(false);

  // Sécurité : Code PIN
  const [hasPin, setHasPin] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'setup' | 'unlock'>('setup');
  const [walkthroughVisible, setWalkthroughVisible] = useState(false);

  // Sécurité : 2FA
  const [toggling2FA, setToggling2FA] = useState(false);

  // Sécurité : Mot de passe
  const [passwordDialogVisible, setPasswordDialogVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Zone Danger : Suppression d'entreprise
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingCompany, setDeletingCompany] = useState(false);
  const [deletionSuccessVisible, setDeletionSuccessVisible] = useState(false);

  useEffect(() => {
    secureStorage.hasPin().then(setHasPin);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    apiClient.get<{name: string; currency: string; logo_uri: string; primary_color: string; is_primary_admin?: boolean}>(ENDPOINTS.companySettings)
      .then(({data}) => {
        setBranding({companyName: data.name, currency: data.currency as any, logoUri: data.logo_uri || null, primaryColor: data.primary_color});
      })
      .catch(() => undefined);
  }, [isAdmin, setBranding]);

  const selectedCurrency = CURRENCIES.find(item => item.code === branding.currency) || CURRENCIES[0];
  
  const selectCurrency = async (currency: typeof CURRENCIES[number]['code']) => {
    if (!isPrimaryAdmin) {
      setSnackbarMessage("Seul l'administrateur principal peut modifier la devise.");
      setSnackbarVisible(true);
      return;
    }
    setSavingCurrency(true);
    try {
      await apiClient.patch(ENDPOINTS.companySettings, {currency});
      setBranding({currency});
      setCurrencyDialogVisible(false);
      setSnackbarMessage('Devise de l’entreprise mise à jour.');
      setSnackbarVisible(true);
    } catch {
      setSnackbarMessage('La devise n’a pas pu être enregistrée.');
      setSnackbarVisible(true);
    } finally { 
      setSavingCurrency(false); 
    }
  };

  const handleOpenCompanyDialog = () => {
    setCompanyNameInput(branding.companyName || '');
    setAppNameInput(branding.appName || appConfig.defaultAppName);
    setLogoUriInput(branding.logoUri || null);
    setPrimaryColorInput(branding.primaryColor || '#6fc6e0');
    setCompanyDialogVisible(true);
  };

  const handlePickLogo = () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
        const file = e.target?.files?.[0];
        if (file) {
          // Vérification de taille : max 50 Ko avant compression
          if (file.size > 51200) {
            setSnackbarMessage('Le logo est trop volumineux. Veuillez sélectionner une image de moins de 50 Ko.');
            setSnackbarVisible(true);
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              // Redimensionner le logo à max 400x400 et compression JPEG 72%
              const img = new window.Image();
              img.onload = () => {
                const MAX = 400;
                let {width, height} = img;
                const ratio = Math.min(MAX / width, MAX / height, 1);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, 0, 0, width, height);
                  const compressed = canvas.toDataURL('image/jpeg', 0.72);
                  setLogoUriInput(compressed);
                }
              };
              img.src = reader.result;
            }
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
      return;
    }
  };

  const handleSaveCompanyConfig = async () => {
    if (!companyNameInput.trim()) {
      setSnackbarMessage('Le nom de la société est requis.');
      setSnackbarVisible(true);
      return;
    }
    if (!appNameInput.trim()) {
      setSnackbarMessage("Le nom de l’application est requis.");
      setSnackbarVisible(true);
      return;
    }
    try {
      await apiClient.patch(ENDPOINTS.companySettings, {
        name: companyNameInput.trim(),
        logo_uri: logoUriInput || '',
        primary_color: primaryColorInput,
      });
    } catch (e) {
      setSnackbarMessage(extractErrorMessage(e, 'Les informations entreprise ne peuvent pas être enregistrées.'));
      setSnackbarVisible(true);
      return;
    }
    setBranding({
      appName: appNameInput.trim(),
      companyName: companyNameInput.trim(),
      logoUri: logoUriInput,
      primaryColor: primaryColorInput,
    });
    setCompanyDialogVisible(false);
    setSnackbarMessage('Informations entreprise enregistrées avec succès.');
    setSnackbarVisible(true);
  };

  const handleToggle2FA = async (enable: boolean) => {
    setToggling2FA(true);
    try {
      await apiClient.patch(ENDPOINTS.security2FAToggle, {enable});
      await refreshProfile();
      setSnackbarMessage(enable ? 'Authentification 2FA activée.' : 'Authentification 2FA désactivée.');
      setSnackbarVisible(true);
    } catch (e) {
      setSnackbarMessage(extractErrorMessage(e, 'Impossible de modifier le 2FA.'));
      setSnackbarVisible(true);
    } finally {
      setToggling2FA(false);
    }
  };

  const handlePinSuccess = () => {
    setPinModalVisible(false);
    setHasPin(true);
    setSnackbarMessage('Code PIN enregistré avec succès.');
    setSnackbarVisible(true);
  };

  const handleRemovePin = async () => {
    await secureStorage.clearPin();
    setHasPin(false);
    setSnackbarMessage('Code PIN désactivé.');
    setSnackbarVisible(true);
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    if (!currentPassword.trim()) {
      setPasswordError('Veuillez saisir votre mot de passe actuel.');
      return;
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      setPasswordError('Le nouveau mot de passe doit comporter au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError('Le nouveau mot de passe doit être différent du mot de passe actuel.');
      return;
    }

    setChangingPassword(true);
    try {
      await apiClient.post(ENDPOINTS.changePassword, {
        current_password: currentPassword.trim(),
        new_password: newPassword.trim(),
      });
      setPasswordDialogVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSnackbarMessage('Mot de passe mis à jour avec succès. Un email de confirmation vous a été envoyé.');
      setSnackbarVisible(true);
    } catch (e) {
      setPasswordError(extractErrorMessage(e, 'Mot de passe actuel incorrect ou invalide.'));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteCompany = async () => {
    if (!deletePassword.trim()) {
      setSnackbarMessage('Veuillez saisir votre mot de passe administrateur.');
      setSnackbarVisible(true);
      return;
    }
    setDeletingCompany(true);
    try {
      await apiClient.delete(ENDPOINTS.companyDelete, {
        data: {password: deletePassword.trim()},
      });
      setDeleteDialogVisible(false);
      setDeletionSuccessVisible(true);
    } catch (e) {
      setSnackbarMessage(extractErrorMessage(e, 'Échec de la suppression de l’entreprise. Mot de passe invalide.'));
      setSnackbarVisible(true);
    } finally {
      setDeletingCompany(false);
    }
  };

  const handleFinishDeletionAndLogout = async () => {
    setDeletionSuccessVisible(false);
    await secureStorage.clearToken();
    await secureStorage.clearPin();
    useBrandingStore.getState().resetCompanyBranding();
    await logout();
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader onMenuPress={() => navigation.openDrawer()} />

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={[styles.headerTitleWrap, {backgroundColor: theme.colors.background}]}>
          <Text
            variant="headlineSmall"
            style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
            Paramètres & Sécurité
          </Text>
          <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            Gestion de votre entreprise et sécurité des accès
          </Text>
        </View>

        {/* Espace Entreprise (Visible pour les admins) */}
        {isAdmin && (
          <Pressable onPress={isPrimaryAdmin ? handleOpenCompanyDialog : undefined}>
            {({pressed}) => (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: pressed && isPrimaryAdmin ? theme.colors.primary : theme.colors.outline,
                  },
                ]}>
                <View style={styles.cardHeader}>
                  <View style={{flex: 1}}>
                    <View style={styles.titleRowFlex}>
                      <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                        Espace Entreprise
                      </Text>
                      {isPrimaryAdmin ? (
                        <View
                          style={[
                            styles.editBadge,
                            {backgroundColor: '#6fc6e01f'},
                          ]}>
                          <Text style={styles.editBadgeText}>Modifier</Text>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.editBadge,
                            {backgroundColor: 'rgba(255, 165, 2, 0.12)'},
                          ]}>
                          <Text style={[styles.editBadgeText, {color: '#FFA502'}]}>Lecture seule</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                      {isPrimaryAdmin
                        ? 'Nom légal, logo officiel et couleur d’accentuation'
                        : "Seul l'admin principal peut modifier ces informations"}
                    </Text>
                  </View>
                  {isPrimaryAdmin && (
                    <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                  )}
                </View>

                <View
                  style={[
                    styles.companyPreviewRow,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.outline,
                    },
                  ]}>
                  {branding.logoUri ? (
                    <Image
                      source={{uri: branding.logoUri}}
                      style={styles.companyLogoThumb}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={[styles.companyLogoPlaceholder, {backgroundColor: '#6fc6e01f'}]}>
                      <Text style={{color: '#6fc6e0', fontWeight: '900', fontSize: 18}}>
                        {branding.companyName ? branding.companyName.charAt(0).toUpperCase() : 'E'}
                      </Text>
                    </View>
                  )}
                  <View style={{flex: 1}}>
                    <Text style={[styles.companyNameText, {color: theme.colors.onSurface}]}>
                      {branding.companyName || 'Non défini'}
                    </Text>
                    <Text style={[styles.companySubText, {color: theme.colors.onSurfaceVariant}]}>
                      {branding.logoUri ? 'Logo personnalisé actif' : 'Aucun logo configuré'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.colorDotPreview,
                      {backgroundColor: branding.primaryColor || '#6fc6e0'},
                    ]}
                  />
                </View>
              </View>
            )}
          </Pressable>
        )}

        {/* Devise & Unité monétaire (Réservé exclusivement à l'Admin Principal) */}
        {isPrimaryAdmin && (
          <Pressable onPress={() => setCurrencyDialogVisible(true)}>
            {({pressed}) => (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: pressed ? theme.colors.primary : theme.colors.outline,
                  },
                ]}>
                <View style={styles.cardHeader}>
                  <View style={{flex: 1}}>
                    <View style={[{flexDirection: 'row', alignItems: 'center'}, {gap: 6} as any]}>
                      <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                        Unité monétaire & Devise
                      </Text>
                      <View style={[styles.roleBadgeSmall, {backgroundColor: '#6fc6e01f'}]}>
                        <Text style={{color: '#6fc6e0', fontSize: 9, fontWeight: '800'}}>ADMIN PRINCIPAL</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.currencyBadge}>
                    <Text style={styles.currencyBadgeText}>
                      {selectedCurrency.code} · {selectedCurrency.symbol}
                    </Text>
                  </View>
                  <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                </View>
              </View>
            )}
          </Pressable>
        )}

        {/* Sécurité Avancée (PIN 4 chiffres, 2FA, Mot de passe) */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Sécurité & Authentification
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Mot de passe, code PIN et double facteur
              </Text>
            </View>
          </View>

          {/* Changer le mot de passe */}
          <View style={styles.settingRowBetween}>
            <View style={{flex: 1, paddingRight: spacing.sm}}>
              <Text style={[styles.settingMainText, {color: theme.colors.onSurface}]}>
                Mot de passe de connexion
              </Text>
              <Text style={[styles.settingSubText, {color: theme.colors.onSurfaceVariant}]}>
                Mettre à jour avec vérification de l’ancien mot de passe
              </Text>
            </View>
            <Button
              mode="contained-tonal"
              compact
              icon="lock-reset"
              onPress={() => {
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setPasswordError('');
                setPasswordDialogVisible(true);
              }}>
              Modifier
            </Button>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline, marginVertical: spacing.sm}]} />

          {/* Code PIN 4 chiffres & Biométrie */}
          <View style={styles.settingRowBetween}>
            <View style={{flex: 1, paddingRight: spacing.sm}}>
              <Text style={[styles.settingMainText, {color: theme.colors.onSurface}]}>
                Code PIN & Biométrie (Empreinte / Face ID)
              </Text>
              <Text style={[styles.settingSubText, {color: theme.colors.onSurfaceVariant}]}>
                {hasPin
                  ? 'Verrouillage local actif (PIN + Reconnaissance biométrique)'
                  : 'Protégez l’accès direct à vos données avec votre empreinte ou un PIN'}
              </Text>
            </View>
            {hasPin ? (
              <View style={styles.pinButtonsRow}>
                <Button
                  mode="outlined"
                  compact
                  onPress={() => {
                    setPinModalMode('setup');
                    setPinModalVisible(true);
                  }}>
                  Changer
                </Button>
                <Button
                  mode="text"
                  compact
                  textColor="#FF4757"
                  onPress={handleRemovePin}>
                  Retirer
                </Button>
              </View>
            ) : (
              <Button
                mode="contained-tonal"
                compact
                onPress={() => {
                  setPinModalMode('setup');
                  setPinModalVisible(true);
                }}>
                Activer
              </Button>
            )}
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline, marginVertical: spacing.sm}]} />

          {/* Authentification à deux facteurs (2FA) */}
          <View style={styles.settingRowBetween}>
            <View style={{flex: 1, paddingRight: spacing.sm}}>
              <Text style={[styles.settingMainText, {color: theme.colors.onSurface}]}>
                Authentification à deux facteurs (2FA)
              </Text>
              <Text style={[styles.settingSubText, {color: theme.colors.onSurfaceVariant}]}>
                Exige un code à 6 chiffres envoyé par SMS/Email à chaque connexion
              </Text>
            </View>
            <Switch
              value={!!user?.two_factor_enabled}
              disabled={toggling2FA}
              onValueChange={handleToggle2FA}
              trackColor={{
                false: 'rgba(0, 0, 0, 0.1)',
                true: 'rgba(0, 229, 153, 0.3)',
              }}
              thumbColor={user?.two_factor_enabled ? '#6fc6e0' : '#FFFFFF'}
            />
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline, marginVertical: spacing.sm}]} />

          <View style={styles.settingRow}>
            <Text style={[styles.settingKey, {color: theme.colors.onSurfaceVariant}]}>
              Chiffrement des flux
            </Text>
            <Text style={styles.settingValHighlight}>TLS 1.3 / HTTPS</Text>
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingKey, {color: theme.colors.onSurfaceVariant}]}>
              Cloisonnement entreprise
            </Text>
            <Text style={[styles.settingVal, {color: theme.colors.onSurface}]}>
              Multi-tenant strict & indépendant
            </Text>
          </View>
        </View>

        {/* Interface Visuelle */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Interface Visuelle
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Thème et contraste d'affichage
              </Text>
            </View>
          </View>

          <View style={styles.settingRowBetween}>
            <View>
              <Text style={[styles.settingMainText, {color: theme.colors.onSurface}]}>
                Mode Sombre
              </Text>
              <Text style={[styles.settingSubText, {color: theme.colors.onSurfaceVariant}]}>
                {darkMode ? 'Palette Obsidian & Néon' : 'Palette Claire Pro'}
              </Text>
            </View>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{
                false: 'rgba(0, 0, 0, 0.1)',
                true: 'rgba(0, 229, 153, 0.3)',
              }}
              thumbColor={darkMode ? '#6fc6e0' : '#FFFFFF'}
            />
          </View>
        </View>

        {/* Aide & Prise en main */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <View style={{flex: 1}}>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Visite Guidée & Prise en Main
              </Text>
              <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                Découvrez les fonctionnalités clés sur le terrain
              </Text>
            </View>
          </View>

          <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 18, marginBottom: spacing.md}}>
            Vous pouvez relancer à tout moment le tutoriel interactif expliquant la navigation, le scanner de codes-barres, le bouton d'action flottant et les raccourcis.
          </Text>

          <Button
            mode="outlined"
            icon="play-circle-outline"
            onPress={() => setWalkthroughVisible(true)}>
            Lancer la visite guidée
          </Button>
        </View>

        {/* Zone de Danger (Uniquement Admin Principal) */}
        {isPrimaryAdmin && (
          <View
            style={[
              styles.card,
              {
                backgroundColor: 'rgba(255, 71, 87, 0.05)',
                borderColor: 'rgba(255, 71, 87, 0.3)',
              },
            ]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, {backgroundColor: 'rgba(255, 71, 87, 0.14)'}]}>
                <Icon source="alert-octagon-outline" size={20} color="#FF4757" />
              </View>
              <View style={{flex: 1}}>
                <Text style={[styles.cardTitle, {color: '#FF4757'}]}>
                  Zone de Danger — Suppression
                </Text>
                <Text style={[styles.cardSub, {color: theme.colors.onSurfaceVariant}]}>
                  Action irréversible sur votre entreprise
                </Text>
              </View>
            </View>

            <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 18, marginBottom: spacing.md}}>
              La suppression de votre entreprise entraînera la destruction définitive de tous vos catalogues produits, stocks, factures, ainsi que la révocation immédiate de tous les comptes membres et de votre compte créateur.
            </Text>

            <Button
              mode="contained"
              buttonColor="#FF4757"
              textColor="#FFFFFF"
              icon="delete-forever"
              onPress={() => {
                setDeletePassword('');
                setDeleteDialogVisible(true);
              }}>
              Supprimer mon entreprise
            </Button>
          </View>
        )}
      </ScrollView>

      {/* Dialogs dans Portal */}
      <Portal>
        {/* Dialog Devise */}
        <Dialog visible={currencyDialogVisible} onDismiss={() => !savingCurrency && setCurrencyDialogVisible(false)} style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: theme.colors.onSurface}]}>Devise de l’entreprise</Dialog.Title>
          <Dialog.Content>
            <Text style={{color: theme.colors.onSurfaceVariant, marginBottom: spacing.sm}}>Ce paramètre est modifiable uniquement par l’administrateur principal.</Text>
            {CURRENCIES.map(item => (
              <Pressable
                key={item.code}
                disabled={savingCurrency}
                onPress={() => selectCurrency(item.code)}
                style={[
                  styles.currencyOption,
                  {
                    borderColor: branding.currency === item.code ? '#6fc6e0' : theme.colors.outline,
                    backgroundColor: branding.currency === item.code ? 'rgba(0,229,153,0.10)' : theme.colors.background,
                  },
                ]}>
                <View style={styles.currencySymbol}><Text style={styles.currencySymbolText}>{item.symbol}</Text></View>
                <View style={{flex: 1}}><Text style={{color: theme.colors.onSurface, fontWeight: '800'}}>{item.code}</Text><Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12}}>{item.label}</Text></View>
                {branding.currency === item.code ? <Icon source="check-circle" color="#6fc6e0" size={20} /> : null}
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions><Button disabled={savingCurrency} onPress={() => setCurrencyDialogVisible(false)}>Fermer</Button></Dialog.Actions>
        </Dialog>

        {/* Dialog Changement de Mot de Passe */}
        <Dialog
          visible={passwordDialogVisible}
          onDismiss={() => !changingPassword && setPasswordDialogVisible(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: theme.colors.onSurface}]}>
            Changer le mot de passe
          </Dialog.Title>
          <Dialog.Content>
            <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 13, marginBottom: spacing.sm}}>
              Pour votre sécurité, veuillez renseigner votre mot de passe actuel avant de définir un nouveau.
            </Text>

            <TextInput
              mode="outlined"
              label="Ancien mot de passe *"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry={!showCurrentPassword}
              right={
                <TextInput.Icon
                  icon={showCurrentPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                />
              }
              style={styles.dialogInput}
              outlineStyle={{borderColor: theme.colors.outline}}
            />

            <TextInput
              mode="outlined"
              label="Nouveau mot de passe *"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showNewPassword}
              right={
                <TextInput.Icon
                  icon={showNewPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowNewPassword(!showNewPassword)}
                />
              }
              style={styles.dialogInput}
              outlineStyle={{borderColor: theme.colors.outline}}
            />

            <TextInput
              mode="outlined"
              label="Confirmer le nouveau mot de passe *"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showNewPassword}
              style={styles.dialogInput}
              outlineStyle={{borderColor: theme.colors.outline}}
            />

            {!!passwordError && (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8} as any}>
                <Icon source="alert-circle" size={16} color="#FF4757" />
                <Text style={{color: '#FF4757', fontSize: 12, flex: 1}}>{passwordError}</Text>
              </View>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={changingPassword} onPress={() => setPasswordDialogVisible(false)}>
              Annuler
            </Button>
            <Button
              mode="contained"
              loading={changingPassword}
              disabled={changingPassword}
              onPress={handleChangePassword}>
              Enregistrer
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Dialog Configuration Entreprise */}
        <Dialog
          visible={companyDialogVisible}
          onDismiss={() => setCompanyDialogVisible(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: theme.colors.onSurface}]}>
            Espace Entreprise & Marque
          </Dialog.Title>
          <Dialog.ScrollArea style={{maxHeight: 480}}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingVertical: spacing.sm}}>
              <Text style={[styles.inputLabel, {color: theme.colors.onSurfaceVariant}]}>
                Nom de l’application
              </Text>
              <TextInput
                mode="outlined"
                value={appNameInput}
                onChangeText={setAppNameInput}
                placeholder={appConfig.defaultAppName}
                maxLength={80}
                style={styles.dialogInput}
              />
              <Text style={[styles.companySubText, {color: theme.colors.onSurfaceVariant}]}>
                Ce nom est utilisé dans l’écran de connexion, l’en-tête et la présentation.
              </Text>

              <Text style={[styles.inputLabel, {color: theme.colors.onSurfaceVariant}]}>
                Raison sociale / Nom de la société *
              </Text>
              <TextInput
                mode="outlined"
                value={companyNameInput}
                onChangeText={setCompanyNameInput}
                placeholder="Ex: ACME Distribution"
                style={styles.dialogInput}
              />

              <Text style={[styles.inputLabel, {color: theme.colors.onSurfaceVariant, marginTop: spacing.md}]}>
                Logo officiel de l'entreprise
              </Text>
              <Pressable
                onPress={handlePickLogo}
                style={({pressed}) => [
                  styles.logoPickerCard,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: logoUriInput ? '#6fc6e0' : theme.colors.outline,
                  },
                  pressed && {opacity: 0.8},
                ]}>
                {logoUriInput ? (
                  <View style={styles.logoRowFlex}>
                    <Image
                      source={{uri: logoUriInput}}
                      style={styles.dialogLogoPreview}
                      resizeMode="contain"
                    />
                    <View style={{flex: 1}}>
                      <Text style={{color: '#6fc6e0', fontWeight: '800', fontSize: 13}}>
                        Logo sélectionné
                      </Text>
                      <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>
                        Cliquez pour remplacer
                      </Text>
                    </View>
                    <Pressable
                      onPress={e => {
                        e.stopPropagation();
                        setLogoUriInput(null);
                      }}
                      style={{padding: 6}}>
                      <Icon source="trash-can-outline" size={20} color="#FF4757" />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.logoRowFlex}>
                    <View style={styles.dialogLogoIconCircle}>
                      <Icon source="cloud-upload-outline" size={22} color="#00D2FF" />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={{color: theme.colors.onSurface, fontWeight: '700', fontSize: 13}}>
                        Téléverser un logo
                      </Text>
                      <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>
                        PNG ou SVG transparent recommandé
                      </Text>
                    </View>
                  </View>
                )}
              </Pressable>

              <Text style={[styles.inputLabel, {color: theme.colors.onSurfaceVariant, marginTop: spacing.md}]}>
                Couleur d'accentuation principale
              </Text>
              <View style={styles.colorPresetsRow}>
                {COLOR_PRESETS.map(preset => (
                  <Pressable
                    key={preset.color}
                    onPress={() => setPrimaryColorInput(preset.color)}
                    style={[
                      styles.colorPresetBtn,
                      {backgroundColor: preset.color},
                      primaryColorInput === preset.color && styles.colorPresetSelected,
                    ]}>
                    {primaryColorInput === preset.color && (
                      <Icon source="check" size={16} color="#051A11" />
                    )}
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </Dialog.ScrollArea>

          <Dialog.Actions>
            <Button onPress={() => setCompanyDialogVisible(false)}>Annuler</Button>
            <Button mode="contained" onPress={handleSaveCompanyConfig}>
              Enregistrer
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Dialog Confirmation Suppression Entreprise */}
        <Dialog
          visible={deleteDialogVisible}
          onDismiss={() => !deletingCompany && setDeleteDialogVisible(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface, borderColor: '#FF4757', borderWidth: 1}]}>
          <Dialog.Title style={{color: '#FF4757', fontWeight: '900'}}>
            Suppression définitive de l'entreprise
          </Dialog.Title>
          <Dialog.Content>
            <Text style={{color: theme.colors.onSurfaceVariant, marginBottom: spacing.md, lineHeight: 18}}>
              Attention : Cette action est irréversible. Pour confirmer, veuillez saisir votre mot de passe administrateur.
            </Text>
            <TextInput
              mode="outlined"
              label="Mot de passe administrateur"
              value={deletePassword}
              onChangeText={setDeletePassword}
              secureTextEntry
              textColor={theme.colors.onSurface}
              outlineColor="rgba(255, 71, 87, 0.4)"
              activeOutlineColor="#FF4757"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={deletingCompany} onPress={() => setDeleteDialogVisible(false)}>
              Annuler
            </Button>
            <Button
              mode="contained"
              buttonColor="#FF4757"
              loading={deletingCompany}
              disabled={deletingCompany || !deletePassword.trim()}
              onPress={handleDeleteCompany}>
              Confirmer la suppression
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Dialog Succès Suppression et Redirection */}
        <Dialog
          visible={deletionSuccessVisible}
          dismissable={false}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: '#FF4757'}]}>
            Entreprise et compte supprimés
          </Dialog.Title>
          <Dialog.Content>
            <View style={{alignItems: 'center', marginVertical: spacing.md}}>
              <View style={{width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255, 71, 87, 0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md}}>
                <Icon source="check-circle" size={38} color="#FF4757" />
              </View>
              <Text style={{color: theme.colors.onSurface, fontSize: 15, textAlign: 'center', lineHeight: 22}}>
                Votre entreprise ainsi que votre compte administrateur et toutes les données associées ont été <Text style={{fontWeight: '800'}}>définitivement supprimés avec succès</Text>.
              </Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 13, textAlign: 'center', marginTop: 8}}>
                Un email de confirmation vous a été envoyé. Vous allez être redirigé vers la page de connexion.
              </Text>
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="contained"
              buttonColor="#FF4757"
              textColor="#FFFFFF"
              onPress={handleFinishDeletionAndLogout}
              contentStyle={{height: 46}}>
              Retour à la page de connexion
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Modal PIN à 4 chiffres */}
      <PinLockModal
        visible={pinModalVisible}
        mode={pinModalMode}
        onSuccess={handlePinSuccess}
        onCancel={() => setPinModalVisible(false)}
      />

      {/* Visite guidée interactive */}
      <AppWalkthroughModal
        visible={walkthroughVisible}
        onClose={() => setWalkthroughVisible(false)}
      />

      <FloatingBottomNav activeTab="More" visible={chromeVisible} />
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        theme={{colors: {inverseOnSurface: '#FFFFFF'}}}>
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create<any>({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },
  headerTitleWrap: {
    marginBottom: spacing.md,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontWeight: '800',
    fontSize: 15,
  },
  cardSub: {
    fontSize: 11,
    marginTop: 1,
  },
  editBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  editBadgeText: {
    color: '#6fc6e0',
    fontSize: 10,
    fontWeight: '800',
  },
  companyPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 12,
  },
  companyLogoThumb: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
  },
  companyLogoPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyNameText: {
    fontWeight: '800',
    fontSize: 15,
  },
  companySubText: {
    fontSize: 11,
    marginTop: 1,
  },
  colorDotPreview: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  currencyBadge: {backgroundColor: 'rgba(255,165,2,0.13)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill},
  currencyBadgeText: {color: '#FFA502', fontWeight: '800', fontSize: 11},
  currencyOption: {flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: radii.md, padding: 10, marginBottom: 8},
  currencySymbol: {width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,165,2,0.13)'},
  currencySymbolText: {color: '#FFA502', fontWeight: '900'},
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  settingKey: {
    fontSize: 13,
  },
  settingVal: {
    fontWeight: '600',
    fontSize: 13,
  },
  settingValHighlight: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 13,
  },
  settingMainText: {
    fontWeight: '700',
    fontSize: 14,
  },
  settingSubText: {
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
  },
  dialog: {
    borderRadius: radii.xl,
  },
  dialogTitle: {
    fontWeight: '800',
    fontSize: 17,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  dialogInput: {
    marginBottom: spacing.xs,
  },
  logoPickerCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dialogLogoPreview: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  dialogLogoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 210, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorPresetsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  colorPresetBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorPresetSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    transform: [{scale: 1.1}],
  },
  titleRowFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoRowFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pinButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
});
