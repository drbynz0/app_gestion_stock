import React, {useCallback, useEffect, useState} from 'react';
import {Alert, View, StyleSheet, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, FAB, Surface, useTheme, Icon} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {DiscountsStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {PermissionGate} from '@components/PermissionGate';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {discountService} from '@api/services/discountService';
import {Discount} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {spacing, radii, shadows} from '@theme/theme';
import {formatMoney} from '@utils/currency';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {useWatched} from '@hooks/useWatched';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<DiscountsStackParamList, 'DiscountList'>,
  DrawerNavigationProp<DrawerParamList>
>;

export function DiscountListScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<DiscountsStackParamList, 'DiscountList'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(route.params?.searchQuery || '');
  useEffect(() => { if (route.params?.searchQuery) setQuery(route.params.searchQuery); }, [route.params?.searchQuery]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [promotionToDelete, setPromotionToDelete] = useState<Discount | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDiscounts(await discountService.list());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (discount: Discount) => {
    Alert.alert('Supprimer cette promotion ?', 'La campagne tarifaire sera supprimée.', [
      {text: 'Annuler', style: 'cancel'},
      {text: 'Supprimer', style: 'destructive', onPress: async () => {
        setDeletingId(discount.id);
        try {
          await discountService.remove(discount.id);
          setDiscounts(current => current.filter(item => item.id !== discount.id));
        } finally {
          setDeletingId(null);
        }
      }},
    ]);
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

  const filtered = discounts.filter(d =>
    (!route.params?.focusId || d.id === route.params.focusId) &&
    `${d.title} ${d.product_name || ''}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() =>
          navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()
        }
        showBack={Boolean(route.params?.fromSearch)}
        title="Offres & Promotions"
        onBack={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.navigate('GlobalSearch')}
      />

      <View style={[styles.headerWrap, {backgroundColor: theme.colors.background}]}>
        <View>
          <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
            Offres & Promotions
          </Text>
          <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            {discounts.length} campagne{discounts.length !== 1 ? 's' : ''} tarifaire{discounts.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <PermissionGate privilege="add_product">
          <Pressable
            onPress={() => navigation.navigate('DiscountForm', {})}
            style={({pressed}) => [styles.addBtn, pressed && {opacity: 0.85}]}>
            <Icon source="plus" size={16} color="#051A11" />
            <Text style={styles.addBtnText}>Créer</Text>
          </Pressable>
        </PermissionGate>
      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={5} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="sale"
          title="Aucune promotion"
          description={
            query
              ? 'Aucune remise ne correspond à votre recherche.'
              : 'Stimulez vos ventes en créant des remises ciblées sur vos articles.'
          }
          actionLabel="Créer une promotion"
          onAction={() => navigation.navigate('DiscountForm', {})}
        />
      ) : (
        <FlatList
          key={route.params?.focusId ? `search-${route.params.focusId}` : 'discounts'}
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={d => String(d.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={load}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({item, index}) => {
            const normal = Number(item.normal_price) || 0;
            const promo = Number(item.promotion_price) || 0;
            const discountPct = normal > 0 ? Math.round(((normal - promo) / normal) * 100) : 0;

            return (
              <SwipeableRow
                isFirst={index === 0}
                isLast={index === filtered.length - 1}
                onEdit={() => navigation.navigate('DiscountForm', {discountId: item.id})}
                onDelete={() => {
                  setDeleteError(null);
                  setPromotionToDelete(item);
                }}
                deleteTitle="Supprimer la promotion"
                deleteMessage={`Voulez-vous supprimer la promotion "${item.title}" ?`}>
                <GmailListItem
                  avatar={{
                    icon: 'sale',
                    backgroundColor: 'rgba(255, 165, 2, 0.16)',
                    color: '#FFA502',
                  }}
                  title={item.title}
                  timeOrMeta={formatMoney(promo)}
                  hasDot={discountPct > 0}
                  dotColor="#FF4757"
                  subtitle={`${item.product_name || `Produit #${item.product_id}`} · ${formatMoney(promo)}`}
                  snippet={item.description || `Prix catalogue: ${formatMoney(normal)}`}
                  badge={{
                    label: discountPct > 0 ? `-${discountPct}%` : 'PROMO',
                    color: '#FF4757',
                    backgroundColor: 'rgba(255, 71, 87, 0.14)',
                  }}
                  badge2={
                    normal > promo
                      ? {
                          label: `Barré: ${formatMoney(normal)}`,
                          color: '#FFA502',
                          backgroundColor: 'rgba(255, 165, 2, 0.12)',
                        }
                      : undefined
                  }
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('discount', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('discount', item.id, item.title, item.validity || ''),
                    accessibilityLabel: `Favori ${item.title}`,
                  }}
                  onPress={() => navigation.navigate('DiscountForm', {discountId: item.id})}
                />
              </SwipeableRow>
            );
          }}
        />
      )}

      <FloatingBottomNav activeTab="Products" onTabPress={handleTabPress} visible={chromeVisible} />
      <ConfirmDeleteDialog
        visible={!!promotionToDelete}
        title="Supprimer cette promotion ?"
        description="La campagne tarifaire sera supprimée définitivement."
        loading={deletingId !== null}
        error={deleteError}
        onCancel={() => !deletingId && setPromotionToDelete(null)}
        onConfirm={() => {
          if (!promotionToDelete) return;
          setDeletingId(promotionToDelete.id);
          setDeleteError(null);
          discountService.remove(promotionToDelete.id)
            .then(() => {
              setDiscounts(current => current.filter(item => item.id !== promotionToDelete.id));
              setPromotionToDelete(null);
            })
            .catch(err => setDeleteError(extractErrorMessage(err, 'Impossible de supprimer cette promotion.')))
            .finally(() => setDeletingId(null));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create<any>({
  container: {
    flex: 1,
  },
  headerWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    opacity: 0.6,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6fc6e0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  addBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 13,
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 120,
    gap: 0,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  tagText: {
    color: '#FFA502',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  discountBadge: {
    backgroundColor: 'rgba(255, 71, 87, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  discountBadgeText: {
    color: '#FF4757',
    fontWeight: '900',
    fontSize: 12,
  },
  productName: {
    fontWeight: '800',
    fontSize: 15,
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  promoPrice: {
    fontWeight: '900',
    fontSize: 18,
    color: '#6fc6e0',
  },
  currency: {
    fontSize: 12,
    fontWeight: '700',
  },
  normalPrice: {
    textDecorationLine: 'line-through',
    fontSize: 13,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(100, 116, 139, 0.20)',
  },
  actionPillText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 12,
  },
  priceRowLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
});
