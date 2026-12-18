import React from 'react';
import {View, StyleSheet, Pressable, Platform, Animated, Modal, ScrollView, useWindowDimensions} from 'react-native';
import {Icon, Text, useTheme} from 'react-native-paper';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {radii, shadows, spacing} from '@theme/theme';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {useEffect, useRef} from 'react';
import {usePermissions} from '@hooks/usePermissions';
import {useAuthStore} from '@store/authStore';
import {SvgIcon} from '@components/SvgIcon';

export type TabKey = 'Dashboard' | 'Products' | 'StockMovements' | 'Inventories' | 'More' | 'Statistics';

interface Props {
  activeTab: TabKey;
  onTabPress?: (tab: TabKey) => void;
  visible?: boolean;
  useSvgIcons?: boolean;
}

export function FloatingBottomNav({activeTab, visible = true, useSvgIcons = false}: Props) {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const {height, width} = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const {isAdmin, can, canManageSellers, canViewHistorical} = usePermissions();
  const isPrimaryAdmin = useAuthStore(state => !!state.user?.is_primary_admin);
  const logout = useAuthStore(state => state.logout);
  const menuWidth = Math.min(width - 32, 480);
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const menuProgress = useRef(new Animated.Value(0)).current;
  const [menuMounted, setMenuMounted] = React.useState(false);

  const menuItems = [
    {route: 'Statistics', label: 'Statistiques', icon: 'chart-line'},
    {route: 'StockReturns', label: 'Retours & quarantaine', icon: 'keyboard-return'},
    {route: 'Alerts', label: "Centre d'alertes", icon: 'bell-alert-outline'},
    {route: 'InternalOrders', label: 'Commandes clients', icon: 'cart-outline'},
    ...((isAdmin || can('add_order')) ? [{route: 'ExternalOrders', label: 'Commandes fournisseurs', icon: 'truck-delivery-outline'}] : []),
    {route: 'Customers', label: 'Clients', icon: 'account-group-outline'},
    ...((isAdmin || can('add_supplier')) ? [{route: 'Suppliers', label: 'Fournisseurs', icon: 'handshake-outline'}] : []),
    {route: 'Discounts', label: 'Offres & promotions', icon: 'tag-outline'},
    {route: 'DeliveryNotes', label: 'Bons de livraison', icon: 'file-document-outline'},
    ...(canViewHistorical ? [{route: 'Historical', label: 'Historique', icon: 'history'}] : []),
    {route: 'Watched', label: 'Éléments suivis', icon: 'star-outline'},
    ...(canManageSellers ? [{route: 'Sellers', label: 'Équipe & permissions', icon: 'account-multiple-outline'}] : []),
    {route: 'Profile', label: 'Mon profil', icon: 'account-circle-outline'},
    {route: 'Settings', label: 'Paramètres', icon: 'cog-outline'},
  ];

  const openMenu = () => {
    setMenuMounted(true);
    menuProgress.setValue(reduceMotion ? 1 : 0);
    if (!reduceMotion) requestAnimationFrame(() => Animated.spring(menuProgress, {toValue: 1, useNativeDriver: true, speed: 20, bounciness: 2}).start());
  };

  const closeMenu = (afterClose?: () => void) => {
    if (reduceMotion) {
      menuProgress.setValue(0);
      setMenuMounted(false);
      afterClose?.();
      return;
    }
    Animated.timing(menuProgress, {toValue: 0, duration: 160, useNativeDriver: true}).start(({finished}) => {
      if (finished) {
        setMenuMounted(false);
        afterClose?.();
      }
    });
  };

  const navigateFromDrawer = (route: string) => {
    let target = navigation;
    while (target.getParent && target.getState?.().type !== 'drawer') {
      const parent = target.getParent();
      if (!parent) break;
      target = parent;
    }
    const initialScreenByRoute: Record<string, string> = {
      Products: 'ProductList',
      InternalOrders: 'InternalOrderList',
      ExternalOrders: 'ExternalOrderList',
      Customers: 'CustomerList',
      Suppliers: 'SupplierList',
      Discounts: 'DiscountList',
      DeliveryNotes: 'DeliveryNoteList',
      Sellers: 'SellerList',
      Profile: 'ProfileMain',
    };
    const initialScreen = initialScreenByRoute[route];
    target.dispatch(CommonActions.reset({
      index: 0,
      routes: [{
        name: route,
        ...(initialScreen ? {state: {index: 0, routes: [{name: initialScreen}]}} : {}),
      }],
    }));
  };

  const handleDockPress = (tab: TabKey) => {
    if (tab === 'More') {
      openMenu();
      return;
    }
    navigateFromDrawer(tab);
  };

  useEffect(() => {
    if (reduceMotion) {
      translateY.setValue(visible ? 0 : 110);
      opacity.setValue(visible ? 1 : 0);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(translateY, {toValue: visible ? 0 : 110, duration: 220, useNativeDriver: true}),
      Animated.timing(opacity, {toValue: visible ? 1 : 0, duration: 180, useNativeDriver: true}),
    ]);
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion, translateY, visible]);

  return (
    <>
    <Animated.View
      style={[styles.floatingWrapper, {opacity, transform: [{translateY}]}]}
      pointerEvents={visible ? 'box-none' : 'none'}>
      <View
        style={[
          styles.dock,
          {
            backgroundColor: theme.dark ? 'rgba(15, 20, 29, 0.94)' : theme.colors.surface,
            borderColor: theme.colors.outline,
          },
        ]}>
        {/* Tab 1 : Dashboard */}
        <NavItem
          icon="view-dashboard"
          accessibilityLabel="Tableau de bord"
          label="Accueil"
          active={activeTab === 'Dashboard'}
          useSvgIcons={useSvgIcons}
          reduceMotion={reduceMotion}
          onPress={() => handleDockPress('Dashboard')}
        />

        {/* Tab 2 : Products */}
        <NavItem
          icon="package-variant-closed"
          accessibilityLabel="Produits"
          label="Produits"
          active={activeTab === 'Products'}
          useSvgIcons={useSvgIcons}
          reduceMotion={reduceMotion}
          onPress={() => handleDockPress('Products')}
        />

        {/* Tab 3 : Mouvements */}
        <NavItem
          icon="swap-horizontal"
          accessibilityLabel="Mouvements"
          label="Mouvements"
          active={activeTab === 'StockMovements'}
          useSvgIcons={useSvgIcons}
          reduceMotion={reduceMotion}
          onPress={() => handleDockPress('StockMovements')}
        />

        {/* Tab 4 : Inventaires */}
        <NavItem
          icon="clipboard-check-outline"
          accessibilityLabel="Inventaires"
          label="Inventaires"
          active={activeTab === 'Inventories'}
          useSvgIcons={useSvgIcons}
          reduceMotion={reduceMotion}
          onPress={() => handleDockPress('Inventories')}
        />

        {/* Tab 5 : Menu / Plus */}
        <NavItem
          icon="dots-horizontal"
          accessibilityLabel="Plus d’options et autres rubriques"
          label="Menu"
          active={activeTab === 'More'}
          useSvgIcons={useSvgIcons}
          reduceMotion={reduceMotion}
          onPress={() => handleDockPress('More')}
        />
      </View>
    </Animated.View>
    <Modal visible={menuMounted} transparent animationType="none" statusBarTranslucent onRequestClose={() => closeMenu()}>
      <View style={styles.menuOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => closeMenu()} accessibilityLabel="Fermer le menu" />
        <Animated.View style={[
          styles.menuPanel,
          {backgroundColor: theme.dark ? 'rgba(15, 20, 29, 0.94)' : theme.colors.surface, borderColor: theme.colors.outline, width: menuWidth, left: Math.max(16, (width - menuWidth) / 2), maxHeight: Math.max(260, height - 150), bottom: Platform.OS === 'ios' ? 106 : 98},
          {opacity: menuProgress, transform: [{translateY: menuProgress.interpolate({inputRange: [0, 1], outputRange: [30, 0]})}]},
        ]}>
          <View style={[styles.menuHeader, {borderBottomColor: theme.colors.outline}]}>
            <View>
              <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Navigation</Text>
              <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>Accès aux autres rubriques</Text>
            </View>
            <Pressable onPress={() => closeMenu()} accessibilityRole="button" accessibilityLabel="Fermer le menu" style={styles.menuClose}>
              <NavigationIcon source="close" size={20} color={theme.colors.onSurfaceVariant} useSvgIcons={useSvgIcons} />
            </Pressable>
          </View>
          <ScrollView style={styles.menuList} contentContainerStyle={styles.menuListContent} showsVerticalScrollIndicator={false}>
            {menuItems.map(item => (
              <Pressable
                key={item.route}
                onPress={() => closeMenu(() => navigateFromDrawer(item.route))}
                accessibilityRole="button"
                style={({pressed}) => [styles.menuItem, pressed && {backgroundColor: theme.colors.surfaceVariant}]}>
                <NavigationIcon source={item.icon} size={21} color={theme.colors.primary} useSvgIcons={useSvgIcons} />
                <Text variant="bodyMedium" numberOfLines={1} style={[styles.menuItemLabel, {color: theme.colors.onSurface}]}>{item.label}</Text>
                <NavigationIcon source="chevron-right" size={18} color={theme.colors.onSurfaceVariant} useSvgIcons={useSvgIcons} />
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            onPress={() => closeMenu(() => { if (isPrimaryAdmin) navigateFromDrawer('Storefront'); else void logout(); })}
            accessibilityRole="button"
            style={[styles.menuLogout, {borderTopColor: theme.colors.outline}]}>
            <NavigationIcon source={isPrimaryAdmin ? 'storefront-outline' : 'logout-variant'} size={20} color={isPrimaryAdmin ? theme.colors.primary : '#FF4757'} useSvgIcons={useSvgIcons} />
            <Text variant="bodyMedium" style={{color: '#FF4757', fontWeight: '700', display: isPrimaryAdmin ? 'none' : 'flex'}}>Déconnexion</Text>
            {isPrimaryAdmin && <Text variant="bodyMedium" style={{color: theme.colors.primary, fontWeight: '700'}}>Ma boutique</Text>}
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
    </>
  );
}

function NavItem({
  icon,
  accessibilityLabel,
  label,
  active,
  reduceMotion,
  useSvgIcons,
  onPress,
}: {
  icon: string;
  accessibilityLabel: string;
  label: string;
  active: boolean;
  reduceMotion: boolean;
  useSvgIcons: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const iconScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      iconScale.setValue(1);
      return;
    }
    Animated.spring(iconScale, {
      toValue: active ? 1.12 : 1,
      speed: 22,
      bounciness: 3,
      useNativeDriver: true,
    }).start();
  }, [active, iconScale, reduceMotion]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{selected: active}}
      style={({pressed}) => [
        styles.navItem,
        active && styles.activeItem,
        pressed && {opacity: 0.75},
      ]}>
      <Animated.View style={{transform: [{scale: iconScale}]}}>
        <NavigationIcon
          source={icon}
          size={20}
          color={active ? '#54acbf' : theme.colors.onSurfaceVariant}
          useSvgIcons={useSvgIcons}
        />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.navLabel, {color: active ? '#54acbf' : theme.colors.onSurfaceVariant}]}>{label}</Text>
    </Pressable>
  );
}

function NavigationIcon({source, size, color, useSvgIcons}: {source: string; size: number; color: string; useSvgIcons: boolean}) {
  return useSvgIcons
    ? <SvgIcon name={source} size={size} color={color} />
    : <Icon source={source} size={size} color={color} />;
}

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    elevation: 40,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    ...shadows.floating,
    width: '90%',
    maxWidth: 360,
  },
  navItem: {
    flex: 1,
    minWidth: 48,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeItem: {},
  navLabel: {fontSize: 9, fontWeight: '700', maxWidth: 66},

  menuOverlay: {flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.42)'},
  menuPanel: {position: 'absolute', borderRadius: radii.xl, borderWidth: 1, overflow: 'hidden', ...shadows.floating},
  menuHeader: {minHeight: 68, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth},
  menuClose: {width: 40, height: 40, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center'},
  menuList: {flexShrink: 1},
  menuListContent: {padding: spacing.sm, gap: 3},
  menuItem: {minHeight: 48, borderRadius: radii.md, paddingHorizontal: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  menuItemLabel: {flex: 1, fontWeight: '600'},
  menuLogout: {minHeight: 54, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth},
});
