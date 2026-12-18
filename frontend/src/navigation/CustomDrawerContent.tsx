import React from 'react';
import {View, StyleSheet, Image, Pressable} from 'react-native';
import {DrawerContentScrollView, DrawerItemList, DrawerContentComponentProps} from '@react-navigation/drawer';
import {Text, Avatar, Icon, useTheme} from 'react-native-paper';
import {useAuthStore} from '@store/authStore';
import {useBrandingStore} from '@store/brandingStore';
import {radii, spacing} from '@theme/theme';

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const branding = useBrandingStore(s => s.branding);
  const theme = useTheme();

  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || 'U';
  const roleName = user?.is_primary_admin
    ? 'Admin Principal'
    : user?.user_type === 'ADMIN'
      ? 'Administrateur'
      : 'Vendeur';

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{paddingTop: 0, paddingBottom: 12}}
        accessibilityLabel="Menu principal">

        {/* Premium Header */}
        <View style={[styles.header, {borderColor: theme.colors.outline}]}>
          <View style={styles.headerTop}>
            {/* Avatar / Logo */}
            <View style={styles.avatarWrap}>
              {branding.logoUri ? (
                <Image
                  source={{uri: branding.logoUri}}
                  style={[styles.logoImg, {backgroundColor: theme.colors.surfaceVariant}] as any}
                  resizeMode="contain"
                />
              ) : (
                <Avatar.Text
                  size={52}
                  label={initials}
                  style={[styles.avatar, {backgroundColor: '#6fc6e01f'}]}
                  color="#6fc6e0"
                />
              )}
              <View style={[styles.onlineDot, {backgroundColor: '#6fc6e0', borderColor: theme.colors.background}]} />
            </View>

            {/* Close button */}
            <Pressable
              onPress={() => props.navigation.closeDrawer()}
              accessibilityRole="button"
              accessibilityLabel="Fermer le menu"
              style={[styles.closeBtn, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}]}>
              <Icon source="close" size={18} color={theme.colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={styles.headerInfo}>
            <Text
              variant="titleMedium"
              style={[styles.userName, {color: theme.colors.onSurface}]}
              numberOfLines={1}>
              {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Utilisateur'}
            </Text>
            <Text
              variant="bodySmall"
              style={[styles.companyName, {color: theme.colors.onSurfaceVariant}]}
              numberOfLines={1}>
              {branding.companyName || 'Mon Entreprise'}
            </Text>
          </View>

        </View>

        {/* Section Label */}
        <View style={styles.sectionLabel}>
          <Text style={[styles.sectionLabelText, {color: theme.colors.onSurfaceVariant}]}>
            NAVIGATION
          </Text>
        </View>

        {/* Drawer Items */}
        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      {/* Bottom Section */}
      <View style={[styles.bottomSection, {borderTopColor: theme.colors.outline}]}>
        {/* Version & Platform */}
        <View style={styles.versionRow}>
          <Icon source="shield-check-outline" size={14} color={theme.colors.onSurfaceVariant} />
          <Text style={[styles.versionText, {color: theme.colors.onSurfaceVariant}]}>
            v2.5.0 · B2B Sécurisé
          </Text>
        </View>

        {user?.is_primary_admin && (
          <Pressable
            onPress={() => props.navigation.navigate('Storefront' as never)}
            accessibilityRole="button"
            style={({pressed}) => [styles.storeBtn, pressed && {opacity: 0.78}]}>
            <Icon source="storefront-outline" size={18} color="#6fc6e0" />
            <Text style={styles.storeText}>Ma boutique</Text>
          </Pressable>
        )}

        {/* Logout Button */}
        <Pressable
          onPress={() => logout()}
          style={({pressed}) => [
            styles.logoutBtn,
            user?.is_primary_admin && {display: 'none'},
            {
              backgroundColor: 'rgba(255, 71, 87, 0.08)',
              borderColor: 'rgba(255, 71, 87, 0.2)',
            },
            pressed && {opacity: 0.75, backgroundColor: 'rgba(255, 71, 87, 0.15)'},
          ]}>
          <Icon source="logout-variant" size={18} color="#FF4757" />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingTop: 32,
    borderBottomWidth: 1,
    marginBottom: 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    borderWidth: 1.5,
    borderColor: '#6fc6e040',
  },
  logoImg: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerInfo: {},
  userName: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  companyName: {
    fontWeight: '500',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6fc6e0',
    marginRight: 6,
  },
  roleText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  sectionLabel: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  sectionLabelText: {
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  bottomSection: {
    borderTopWidth: 1,
    padding: spacing.md,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  versionText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginLeft: 6,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  storeBtn: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(111, 198, 224, 0.28)',
    backgroundColor: 'rgba(111, 198, 224, 0.1)',
  },
  storeText: {color: '#6fc6e0', fontWeight: '800', fontSize: 14, marginLeft: 8},
  logoutText: {
    color: '#FF4757',
    fontWeight: '700',
    fontSize: 14,
    marginLeft: 8,
  },
});
