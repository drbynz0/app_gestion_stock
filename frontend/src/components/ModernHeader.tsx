import React from 'react';
import {Animated, Image, Pressable, StyleSheet, View} from 'react-native';
import {Avatar, Icon, Text, useTheme} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {useAuthStore} from '@store/authStore';
import {useBrandingStore} from '@store/brandingStore';
import {useNetworkStore} from '@store/networkStore';
import {radii, spacing} from '@theme/theme';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {SvgIcon} from '@components/SvgIcon';
import {AppLogo} from '@components/AppLogo';

interface Props {
  onMenuPress?: () => void;
  onSearchPress?: () => void;
  onNotificationsPress?: () => void;
  onStatisticsPress?: () => void;
  onIdentityPress?: () => void;
  showIdentity?: boolean;
  identityVisible?: boolean;
  badgeCount?: number;
  showBack?: boolean;
  showBackActions?: boolean;
  useSvgIcons?: boolean;
  onBack?: () => void;
  title?: string;
}

export function ModernHeader({
  onMenuPress,
  onSearchPress,
  onNotificationsPress,
  onStatisticsPress,
  onIdentityPress,
  showIdentity = false,
  identityVisible = true,
  badgeCount = 0,
  showBack = false,
  showBackActions = true,
  useSvgIcons = false,
  onBack,
  title,
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const identityHeight = React.useRef(new Animated.Value(showIdentity && identityVisible ? 48 : 0)).current;
  const navigation = useNavigation<any>();
  const user = useAuthStore(s => s.user);
  const branding = useBrandingStore(s => s.branding);
  const isOffline = useNetworkStore(s => s.isOffline);
  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || 'GS';
  const role = user?.is_primary_admin
    ? 'Admin principal'
    : user?.user_type === 'ADMIN'
      ? 'Administrateur'
      : 'Vendeur';

  React.useEffect(() => {
    const targetHeight = showIdentity && identityVisible ? 48 : 0;
    if (reduceMotion) {
      identityHeight.setValue(targetHeight);
      return;
    }
    const animation = Animated.timing(identityHeight, {
      toValue: targetHeight,
      duration: 220,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [identityHeight, identityVisible, reduceMotion, showIdentity]);

  const identityAnimationStyle = {
    height: identityHeight,
    opacity: identityHeight.interpolate({inputRange: [0, 48], outputRange: [0, 1]}),
    transform: [{translateY: identityHeight.interpolate({inputRange: [0, 48], outputRange: [-8, 0]})}],
  };
  const navigateToDrawerScreen = (route: string) => {
    let target = navigation;
    while (target.getParent && target.getState?.().type !== 'drawer') {
      const parent = target.getParent();
      if (!parent) break;
      target = parent;
    }
    target.navigate(route);
  };
  const openNotifications = onNotificationsPress ?? (() => navigateToDrawerScreen('Alerts'));

  if (showBack) {
    return (
      <View style={[styles.backHeader, {backgroundColor: theme.colors.background}]}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={({pressed}) => [styles.backBtn, {backgroundColor: theme.colors.surfaceVariant}, pressed && {opacity: 0.7}]}>
          <HeaderIcon source="arrow-left" size={20} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
        </Pressable>
        <Text variant="titleMedium" style={[styles.backTitle, {color: theme.colors.onSurface}]} numberOfLines={1}>
          {title}
        </Text>
        {showBackActions ? (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={onSearchPress ?? (() => navigateToDrawerScreen('GlobalSearch'))}
              accessibilityRole="button"
              accessibilityLabel="Rechercher dans l’application"
              style={({pressed}) => [styles.iconAction, pressed && {opacity: 0.7}]}>
              <HeaderIcon source="magnify" size={25} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
            </Pressable>
            <Pressable onPress={openNotifications} accessibilityRole="button" accessibilityLabel="Alertes" style={({pressed}) => [styles.iconAction, pressed && {opacity: 0.7}]}>
              <HeaderIcon source="bell-outline" size={25} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
              {badgeCount > 0 && <View style={[styles.badgeDot, {borderColor: theme.colors.background}]}><Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text></View>}
            </Pressable>
          </View>
        ) : <View style={styles.backSpacer} />}
      </View>
    );
  }

  return (
    <View>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <HeaderIcon source="wifi-off" size={14} color="#FFFFFF" useSvgIcons={useSvgIcons} />
          <Text style={styles.offlineText}>Hors ligne — vérifiez votre connexion réseau</Text>
        </View>
      )}

      <View style={[styles.header, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <View style={styles.topRow}>
          <AppLogo size={60} />
          <Text numberOfLines={1} style={[styles.appTitle, {color: theme.colors.onSurface}]}>
            {branding.appName || 'SWARAFA'}
          </Text>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onSearchPress ?? (() => navigateToDrawerScreen('GlobalSearch'))}
              accessibilityRole="button"
              accessibilityLabel="Rechercher dans l’application"
              style={({pressed}) => [styles.iconAction, pressed && {opacity: 0.7}]}>
              <HeaderIcon source="magnify" size={29} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
            </Pressable>
            <Pressable
              onPress={onStatisticsPress ?? (() => navigateToDrawerScreen('Statistics'))}
              accessibilityRole="button"
              accessibilityLabel="Ouvrir les statistiques"
              style={({pressed}) => [styles.iconAction, pressed && {opacity: 0.7}]}>
              <HeaderIcon source="chart-bar" size={29} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
            </Pressable>
            <Pressable
              onPress={openNotifications}
              accessibilityRole="button"
              accessibilityLabel={badgeCount > 0 ? `Alertes, ${badgeCount} éléments` : 'Alertes'}
              style={({pressed}) => [styles.iconAction, pressed && {opacity: 0.7}]}>
              <HeaderIcon source="bell-outline" size={28} color={theme.colors.onSurface} useSvgIcons={useSvgIcons} />
              {badgeCount > 0 && (
                <View style={[styles.badgeDot, {borderColor: theme.colors.background}]}>
                  <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {showIdentity && <Animated.View style={[styles.identityContainer, identityAnimationStyle]}>
        <View style={styles.identityRow}>
          <Pressable
            onPress={onIdentityPress ?? (() => navigation.navigate('Profile'))}
            accessibilityRole="button"
            accessibilityLabel="Ouvrir mon profil"
            style={({pressed}) => [styles.avatarWrap, pressed && {opacity: 0.75}]}>
            {branding.logoUri ? (
              <Image source={{uri: branding.logoUri}} style={styles.companyAvatar} resizeMode="cover" />
            ) : (
              <Avatar.Text
                size={42}
                label={initials}
                style={[styles.companyAvatar, {backgroundColor: '#6fc6e01f'}]}
                color="#6fc6e0"
              />
            )}
          </Pressable>
          <View style={styles.identityText}>
            <Text numberOfLines={1} style={[styles.companyLabel, {color: theme.colors.onSurface}]}>
              {branding.companyName || 'Espace Entreprise'}
            </Text>
            <Text numberOfLines={1} style={[styles.roleLabel, {color: theme.colors.onSurfaceVariant}]}>
              {role}
            </Text>
          </View>
        </View>
        </Animated.View>}
      </View>
    </View>
  );
}

function HeaderIcon({source, size, color, useSvgIcons}: {source: string; size: number; color: string; useSvgIcons: boolean}) {
  return useSvgIcons
    ? <SvgIcon name={source} size={size} color={color} />
    : <Icon source={source} size={size} color={color} />;
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.sm,
    paddingTop: 2,
    paddingBottom: 4,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  appTitle: {
    flex: 1,
    minWidth: 0,
    marginLeft: spacing.xs,
    fontSize: 23,
    fontFamily: '',
    fontStyle: 'italic',
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconAction: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  identityContainer: {
    overflow: 'hidden',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
    marginTop: 2,
  },
  avatarWrap: {
    width: 42,
    height: 42,
  },
  companyAvatar: {
    width: 42,
    height: 42,
    borderRadius: radii.pill,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
  },
  companyLabel: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  roleLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  badgeDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    backgroundColor: '#FF4757',
    borderWidth: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  offlineBanner: {
    backgroundColor: '#FF4757',
    paddingVertical: 4,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  backTitle: {
    fontWeight: '800',
    textAlign: 'center',
    flex: 1,
    letterSpacing: -0.2,
  },
  backSpacer: {
    width: 44,
  },
});
