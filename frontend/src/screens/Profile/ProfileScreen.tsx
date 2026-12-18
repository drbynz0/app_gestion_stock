import React, {useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable, Image} from 'react-native';
import {
  Text,
  Icon,
  useTheme,
  Button,
  Snackbar,
} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {ProfileStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {useAuthStore} from '@store/authStore';
import {useBrandingStore} from '@store/brandingStore';
import {spacing, radii, shadows} from '@theme/theme';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type ProfileNav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;
type DrawerNav = DrawerNavigationProp<DrawerParamList>;

export function ProfileScreen() {
  const stackNav = useNavigation<ProfileNav>();
  const drawerNav = useNavigation<DrawerNav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const branding = useBrandingStore(s => s.branding);

  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || 'U';
  const isPrimaryAdmin = !!user?.is_primary_admin;
  const isAdmin = user?.user_type === 'ADMIN';

  const handleLogout = async () => {
    await logout();
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background, paddingBottom: 60}]}>
      <ModernHeader onMenuPress={() => drawerNav.openDrawer()} />

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Profile Hero Card */}
        <View style={[styles.heroCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.avatarWrapper}>
            {branding.logoUri ? (
              <Image
                source={{uri: branding.logoUri}}
                style={[styles.avatar, {backgroundColor: theme.colors.surfaceVariant}]}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.avatar, {backgroundColor: theme.colors.primary}]}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.userName, {color: theme.colors.onSurface}]}>
            {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
          </Text>

          <View style={[styles.handleBadgeRow, {backgroundColor: theme.colors.elevation.level1}]}>
            <Icon source="lock-outline" size={14} color={theme.colors.onSurfaceVariant} />
            <Text style={[styles.userHandle, {color: theme.colors.onSurfaceVariant}]}>@{user?.username}</Text>
          </View>

          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor: isPrimaryAdmin
                  ? '#6fc6e01f'
                  : isAdmin
                    ? 'rgba(0, 210, 255, 0.12)'
                    : 'rgba(255, 165, 2, 0.12)',
                borderColor: isPrimaryAdmin
                  ? 'rgba(0, 229, 153, 0.3)'
                  : isAdmin
                    ? 'rgba(0, 210, 255, 0.3)'
                    : 'rgba(255, 165, 2, 0.3)',
              },
            ]}>
            <Icon
              source={isPrimaryAdmin ? 'shield-crown' : isAdmin ? 'shield-account' : 'account-tie-outline'}
              size={14}
              color={isPrimaryAdmin ? '#6fc6e0' : isAdmin ? '#00D2FF' : '#FFA502'}
            />
            <Text
              style={[
                styles.roleText,
                {color: isPrimaryAdmin ? '#6fc6e0' : isAdmin ? '#00D2FF' : '#FFA502'},
              ]}>
              {isPrimaryAdmin
                ? 'ADMINISTRATEUR PRINCIPAL'
                : isAdmin
                  ? 'ADMINISTRATEUR'
                  : 'COLLABORATEUR / VENDEUR'}
            </Text>
          </View>

          {/* Bouton pour aller vers l'interface dédiée de modification */}
          <Button
            mode="contained-tonal"
            icon="account-edit-outline"
            onPress={() => stackNav.navigate('EditProfile')}
            style={styles.editBtn}
            contentStyle={{height: 44}}>
            Modifier mes informations
          </Button>
        </View>

        {/* Account Details Card */}
        <View style={[styles.sectionCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.sectionHeader}>
            <Icon source="card-account-details-outline" size={18} color="#6fc6e0" />
            <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Informations du Compte</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Nom d'utilisateur</Text>
            <View style={styles.usernameLockRow}>
              <Icon source="lock" size={14} color="#6fc6e0" />
              <Text style={styles.infoValHighlight}>@{user?.username}</Text>
            </View>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline}]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Entreprise</Text>
            <Text style={[styles.infoVal, {color: theme.colors.onSurface}]}>
              {branding.companyName || 'Entreprise principale'}
            </Text>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline}]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Statut du compte</Text>
            <View style={styles.statusPill}>
              <View style={styles.activeDot} />
              <Text style={styles.statusPillText}>Actif & Vérifié</Text>
            </View>
          </View>
        </View>

        {/* Contact Details Card */}
        <View style={[styles.sectionCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.sectionHeader}>
            <Icon source="cellphone-check" size={18} color="#00D2FF" />
            <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Coordonnées vérifiées</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Adresse e-mail</Text>
            <View style={styles.valWithIcon}>
              <Text style={[styles.infoVal, {color: theme.colors.onSurface}]}>{user?.email || 'Non renseigné'}</Text>
              {user?.email_verified && <Icon source="check-decagram" size={16} color="#6fc6e0" />}
            </View>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline}]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Numéro de téléphone</Text>
            <View style={styles.valWithIcon}>
              <Text style={[styles.infoVal, {color: theme.colors.onSurface}]}>{user?.phone || 'Non renseigné'}</Text>
              {user?.phone_verified && <Icon source="check-decagram" size={16} color="#6fc6e0" />}
            </View>
          </View>
        </View>

        {/* Security Summary Card */}
        <View style={[styles.sectionCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.sectionHeader}>
            <Icon source="shield-lock-outline" size={18} color="#A55EEA" />
            <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Sécurité & Double Facteur</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Double Facteur (2FA)</Text>
            <Text style={{color: user?.two_factor_enabled ? '#6fc6e0' : theme.colors.onSurfaceVariant, fontWeight: '700'}}>
              {user?.two_factor_enabled ? 'Activé (SMS / Email)' : 'Désactivé'}
            </Text>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline}]} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, {color: theme.colors.onSurfaceVariant}]}>Gestion du mot de passe</Text>
            <Button
              mode="text"
              compact
              onPress={() => drawerNav.navigate('Settings')}
              labelStyle={{fontSize: 12}}>
              Paramètres sécurité →
            </Button>
          </View>
        </View>

        {isPrimaryAdmin && (
          <Pressable onPress={() => drawerNav.navigate('Storefront')} style={[styles.logoutBtn, {backgroundColor: 'rgba(111, 198, 224, 0.1)', borderColor: 'rgba(111, 198, 224, 0.3)', marginBottom: spacing.sm}]}>
            <Icon source="storefront-outline" size={18} color="#6fc6e0" />
            <Text style={[styles.logoutBtnText, {color: '#6fc6e0'}]}>Ma boutique</Text>
          </Pressable>
        )}
        <Pressable onPress={handleLogout} style={styles.logoutBtn}>
          <Icon source="logout" size={18} color="#FF4757" />
          <Text style={styles.logoutBtnText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>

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
  heroCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  avatarWrapper: {
    marginBottom: spacing.md,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#020617',
    fontWeight: '900',
    fontSize: 26,
  },
  userName: {
    fontWeight: '900',
    fontSize: 20,
    letterSpacing: -0.3,
  },
  handleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  userHandle: {
    fontSize: 12,
    fontWeight: '700',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  editBtn: {
    marginTop: spacing.md,
    borderRadius: radii.md,
  },
  sectionCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontWeight: '800',
    fontSize: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoKey: {
    fontSize: 13,
  },
  infoVal: {
    fontWeight: '600',
    fontSize: 13,
  },
  infoValHighlight: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 13,
  },
  divider: {
    height: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6fc6e01a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6fc6e0',
  },
  statusPillText: {
    color: '#6fc6e0',
    fontSize: 11,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 71, 87, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.25)',
    paddingVertical: 14,
    borderRadius: radii.md,
    marginTop: spacing.md,
  },
  logoutBtnText: {
    color: '#FF4757',
    fontWeight: '800',
    fontSize: 14,
  },
  usernameLockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  valWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
