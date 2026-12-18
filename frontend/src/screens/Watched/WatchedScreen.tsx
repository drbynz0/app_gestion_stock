import React, {useCallback, useState} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
} from 'react-native';
import {Text, useTheme, Icon} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {GmailListItem} from '@components/GmailListItem';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {watchedService, WatchedItem, WatchedItemType} from '@api/services/watchedService';
import {spacing, radii} from '@theme/theme';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {FilterMenuButton} from '@components/FilterMenuButton';

type Nav = DrawerNavigationProp<DrawerParamList, 'Watched'>;

type FilterOption = {label: string; value: WatchedItemType | 'all'};

const FILTERS: FilterOption[] = [
  {label: 'Tous', value: 'all'},
  {label: 'Produits', value: 'product'},
  {label: 'Clients', value: 'customer'},
  {label: 'Fournisseurs', value: 'supplier'},
  {label: 'Cmd. clients', value: 'internal_order'},
  {label: 'Cmd. fournisseurs', value: 'external_order'},
  {label: 'Inventaires', value: 'inventory'},
  {label: 'Bons de livraison', value: 'delivery_note'},
  {label: 'Promotions', value: 'discount'},
  {label: 'Historique', value: 'historical'},
];

const TYPE_ICON: Record<WatchedItemType, string> = {
  product: 'package-variant-closed',
  customer: 'account-outline',
  supplier: 'handshake-outline',
  internal_order: 'cart-outline',
  external_order: 'truck-delivery-outline',
  inventory: 'clipboard-check-outline',
  delivery_note: 'file-document-outline',
  discount: 'tag-outline',
  historical: 'history',
};

const TYPE_COLOR: Record<WatchedItemType, string> = {
  product: '#6fc6e0',
  customer: '#00D2FF',
  supplier: '#A55EEA',
  internal_order: '#FFA502',
  external_order: '#FF6B6B',
  inventory: '#6fc6e0',
  delivery_note: '#00D2FF',
  discount: '#FF4757',
  historical: '#94A3B8',
};

const TYPE_LABEL: Record<WatchedItemType, string> = {
  product: 'Produit',
  customer: 'Client',
  supplier: 'Fournisseur',
  internal_order: 'Cmd. client',
  external_order: 'Cmd. fournisseur',
  inventory: 'Inventaire',
  delivery_note: 'Bon de livraison',
  discount: 'Promotion',
  historical: 'Historique',
};

export function WatchedScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [items, setItems] = useState<WatchedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<WatchedItemType | 'all'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await watchedService.list();
      setItems(data);
    } catch {
      // silence
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {load();}, [load]));

  const handleUnwatch = async (item: WatchedItem) => {
    // Suppression optimiste
    setItems(prev => prev.filter(i => i.id !== item.id));
    try {
      await watchedService.toggle({
        item_type: item.item_type,
        item_id: item.item_id,
        item_label: item.item_label,
        item_meta: item.item_meta,
      });
    } catch {
      // Rollback
      await load();
    }
  };

  const handlePress = (item: WatchedItem) => {
    // Navigation vers l'écran concerné selon item_type
    switch (item.item_type) {
      case 'product':
        navigation.navigate('Products' as any);
        break;
      case 'customer':
        navigation.navigate('Customers' as any);
        break;
      case 'supplier':
        navigation.navigate('Suppliers' as any);
        break;
      case 'internal_order':
        navigation.navigate('InternalOrders' as any);
        break;
      case 'external_order':
        navigation.navigate('ExternalOrders' as any);
        break;
      case 'inventory':
        navigation.navigate('Inventories' as any);
        break;
      case 'delivery_note':
        navigation.navigate('DeliveryNotes' as any);
        break;
      case 'discount':
        navigation.navigate('Discounts' as any);
        break;
      case 'historical':
        navigation.navigate('Historical' as any);
        break;
    }
  };

  const handleTabPress = (tab: TabKey) => {
    const routeMap: Partial<Record<TabKey, keyof DrawerParamList>> = {
      Dashboard: 'Dashboard',
      Products: 'Products',
      StockMovements: 'StockMovements',
      Inventories: 'Inventories',
    };
    const route = routeMap[tab];
    if (route) navigation.navigate(route as any);
  };

  const filtered =
    filter === 'all' ? items : items.filter(i => i.item_type === filter);

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader onMenuPress={() => navigation.openDrawer()} />

      {/* En-tête */}
      <View style={[styles.headerWrap, {backgroundColor: theme.colors.background}]}>
        <View>
          <Text
            variant="headlineSmall"
            style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
            Éléments suivis
          </Text>
          <Text
            style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            {items.length} élément{items.length !== 1 ? 's' : ''} en suivi
          </Text>
        </View>
        <Pressable
          onPress={load}
          style={[styles.refreshBtn, {backgroundColor: 'rgba(0,229,153,0.1)', borderColor: 'rgba(0,229,153,0.25)'}]}>
          <Icon source="refresh" size={18} color="#6fc6e0" />
        </Pressable>
      </View>

      {/* Filtres */}
      <View style={styles.filterRow}>
        <FilterMenuButton
          icon="filter-variant"
          accessibilityLabel="Filtrer les éléments suivis"
          value={filter}
          options={FILTERS}
          onSelect={v => setFilter(v as any)}
        />
      </View>

      {/* Liste */}
      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={5} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="star-outline"
          title="Aucun élément suivi"
          description={
            filter !== 'all'
              ? 'Aucun élément de ce type dans vos suivis.'
              : 'Appuyez sur ★ depuis n\'importe quelle liste pour ajouter un élément ici.'
          }
        />
      ) : (
        <FlatList
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={load}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({item}) => {
            const color = TYPE_COLOR[item.item_type] || '#6fc6e0';
            const icon = TYPE_ICON[item.item_type] || 'star-outline';
            const typeLabel = TYPE_LABEL[item.item_type] || item.item_type;
            return (
              <GmailListItem
                avatar={{
                  icon,
                  backgroundColor: `${color}20`,
                  color,
                }}
                title={item.item_label}
                timeOrMeta={typeLabel}
                subtitle={item.item_meta || typeLabel}
                snippet={`Suivi depuis ${new Date(item.created_at).toLocaleDateString('fr-FR')}`}
                badge={{
                  label: typeLabel.toUpperCase(),
                  color,
                  backgroundColor: `${color}18`,
                }}
                rightAction={{
                  icon: 'star',
                  activeIcon: 'star',
                  active: true,
                  activeColor: '#F59E0B',
                  onPress: () => handleUnwatch(item),
                  accessibilityLabel: 'Retirer du suivi',
                }}
                onPress={() => handlePress(item)}
              />
            );
          }}
        />
      )}

      <FloatingBottomNav activeTab="Dashboard" onTabPress={handleTabPress} visible={chromeVisible} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  headerWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {opacity: 0.6, fontSize: 12, marginTop: 2},
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: 2,
    paddingBottom: spacing.sm,
  },
  list: {paddingBottom: 120, gap: 0, alignItems: 'stretch'},
});
