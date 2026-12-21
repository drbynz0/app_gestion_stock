import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Animated, Easing, LayoutChangeEvent, View, StyleSheet, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {InternalOrdersStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {StatusBadge} from '@components/StatusBadge';
import {PermissionGate} from '@components/PermissionGate';
import {AppFAB} from '@components/AppFAB';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {internalOrderService} from '@api/services/internalOrderService';
import {InternalOrder, OrderStatus} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {formatMoney} from '@utils/currency';
import {haptics} from '@utils/haptics';
import {useWatched} from '@hooks/useWatched';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {notifySuccess} from '@utils/notifications';
import {FilterMenuButton} from '@components/FilterMenuButton';
import {useReducedMotion} from '@hooks/useReducedMotion';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<InternalOrdersStackParamList, 'InternalOrderList'>,
  DrawerNavigationProp<DrawerParamList>
>;

type FilterStatus = 'ALL' | OrderStatus;
type OrderChannel = 'online' | 'inStore';

export function InternalOrderListScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [orders, setOrders] = useState<InternalOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<FilterStatus>('ALL');
  const [selectedChannel, setSelectedChannel] = useState<OrderChannel>('online');
  const [channelBarWidth, setChannelBarWidth] = useState(0);
  const channelPosition = useRef(new Animated.Value(0)).current;
  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await internalOrderService.list();
      setOrders(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onlineOrders = orders.filter(order => order.type === 'online');
  const inStoreOrders = orders.filter(order => order.type === 'inStore');
  const channelOrders = selectedChannel === 'online' ? onlineOrders : inStoreOrders;
  const filtered = channelOrders.filter(order => selectedStatus === 'ALL' || order.status === selectedStatus);

  const totalRevenue = channelOrders.reduce((sum, order) => sum + (parseFloat(order.total_price) || 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'toPay').length;

  useEffect(() => {
    const target = selectedChannel === 'online' ? 0 : 1;
    if (reduceMotion) {
      channelPosition.setValue(target);
      return;
    }
    const animation = Animated.timing(channelPosition, {
      toValue: target,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [channelPosition, reduceMotion, selectedChannel]);

  const measureChannelBar = (event: LayoutChangeEvent) => {
    setChannelBarWidth(event.nativeEvent.layout.width);
  };

  const selectChannel = (channel: OrderChannel) => {
    if (channel === selectedChannel) return;
    setSelectedChannel(channel);
    setSelectedStatus('ALL');
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
        badgeCount={pendingOrders}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <View style={styles.titleRow}>
          <View>
            <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
              Commandes & Ventes
            </Text>
            <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
              Total: {formatMoney(totalRevenue)}
            </Text>
          </View>

          <PermissionGate privilege="add_order">
            <Pressable
              onPress={() => navigation.navigate('InternalOrderForm', {})}
              style={({pressed}) => [styles.addBtn, {backgroundColor: theme.colors.primary}, pressed && {opacity: 0.85}]}>
              <Icon source="plus" size={16} color={theme.colors.onPrimary} />
              <Text style={[styles.addBtnText, {color: theme.colors.onPrimary}]}>Nouvelle</Text>
            </Pressable>
          </PermissionGate>
        </View>

        <View
          onLayout={measureChannelBar}
          style={[styles.channelBar, {backgroundColor: theme.dark ? '#26384B' : '#CBD5E1'}]}
          accessibilityRole="tablist">
          {channelBarWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.channelThumb,
                {
                  width: (channelBarWidth - 10) / 2,
                  backgroundColor: '#FFFFFF',
                  transform: [{translateX: channelPosition.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, (channelBarWidth - 10) / 2],
                  })}],
                },
              ]}
            />
          )}
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{selected: selectedChannel === 'online'}}
            onPress={() => selectChannel('online')}
            style={styles.channelOption}>
            <Text style={[styles.channelLabel, {color: selectedChannel === 'online' ? '#0F172A' : theme.colors.onSurfaceVariant}]}>En ligne</Text>
            <Text style={[styles.channelCount, {color: selectedChannel === 'online' ? '#047857' : theme.colors.onSurfaceVariant}]}>{onlineOrders.length}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{selected: selectedChannel === 'inStore'}}
            onPress={() => selectChannel('inStore')}
            style={styles.channelOption}>
            <Text style={[styles.channelLabel, {color: selectedChannel === 'inStore' ? '#0F172A' : theme.colors.onSurfaceVariant}]}>En boutique</Text>
            <Text style={[styles.channelCount, {color: selectedChannel === 'inStore' ? '#047857' : theme.colors.onSurfaceVariant}]}>{inStoreOrders.length}</Text>
          </Pressable>
        </View>

        {/* Status filter */}
        <View style={styles.pillsRow}>
          <FilterMenuButton<FilterStatus>
            icon="filter-variant"
            accessibilityLabel="Filtrer les commandes par statut"
            value={selectedStatus}
            options={[
              {label: `Toutes (${channelOrders.length})`, value: 'ALL'},
              {label: 'En attente', value: 'pending'},
              {label: 'Livrées', value: 'completed'},
            ]}
            onSelect={value => setSelectedStatus(value as FilterStatus)}
          />
        </View>
      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={6} />
        </View>
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="cart-outline"
          title="Aucune commande trouvée"
          description="Enregistrez votre première commande client."
          actionLabel="Créer une commande"
          onAction={() => navigation.navigate('InternalOrderForm', {})}
        />
      ) : (
        <FlatList
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={filtered}
          keyExtractor={o => String(o.id)}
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
            const formattedDate = item.date
              ? format(new Date(item.date), 'dd/MM/yyyy')
              : 'N/A';
            return (
              <SwipeableRow
                isFirst={index === 0}
                isLast={index === filtered.length - 1}
                editLabel="Consulter"
                onEdit={() => navigation.navigate('InternalOrderDetail', {orderId: item.id})}
                onDelete={async () => {
                  try {
                    await internalOrderService.remove(item.id);
                    notifySuccess('Commande client supprimée avec succès !');
                    load();
                  } catch {}
                }}
                deleteTitle="Supprimer la commande"
                deleteMessage={`Voulez-vous supprimer la commande #${item.order_num} ?`}>
                <GmailListItem
                  avatar={{
                    icon: item.type === 'online' ? 'web' : 'storefront-outline',
                    text: item.client_name,
                    backgroundColor: 'rgba(0, 229, 153, 0.16)',
                    color: '#6fc6e0',
                  }}
                  title={`Commande #${item.order_num}`}
                  timeOrMeta={formatMoney(item.total_price)}
                  hasDot={item.status === 'pending' || item.status === 'processing'}
                  dotColor="#6fc6e0"
                  subtitle={`${item.client_name} · ${formattedDate}`}
                  snippet={`${item.items?.length ?? 1} article(s) · Type: ${item.type === 'online' ? 'En ligne' : 'Magasin'}`}
                  badge={{
                    label: item.status === 'completed' ? 'VALIDÉE' : item.status === 'pending' ? 'EN ATTENTE' : item.status === 'processing' ? 'EN COURS' : String(item.status).toUpperCase(),
                    color: item.status === 'completed' ? '#6fc6e0' : item.status === 'pending' ? '#FFA502' : '#00D2FF',
                    backgroundColor: item.status === 'completed' ? 'rgba(0, 229, 153, 0.14)' : item.status === 'pending' ? 'rgba(255, 165, 2, 0.14)' : 'rgba(0, 210, 255, 0.14)',
                  }}
                  badge2={{
                    label: item.type === 'online' ? 'EN LIGNE' : 'MAGASIN',
                    color: '#A55EEA',
                    backgroundColor: 'rgba(165, 94, 234, 0.12)',
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('internal_order', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('internal_order', item.id, `Commande #${item.order_num}`, item.client_name || ''),
                    accessibilityLabel: `Favori #${item.order_num}`,
                  }}
                  onPress={() => navigation.navigate('InternalOrderDetail', {orderId: item.id})}
                />
              </SwipeableRow>
            );
          }}
        />
      )}

      <AppFAB
        privilege="add_order"
        onPress={() => navigation.navigate('InternalOrderForm', {})}
      />
      <FloatingBottomNav activeTab="More" visible={chromeVisible} />
    </View>
  );
}

const styles = StyleSheet.create<any>({
  container: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  channelBar: {
    height: 54,
    borderRadius: radii.pill,
    padding: 5,
    flexDirection: 'row',
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  channelThumb: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    borderRadius: radii.pill,
    elevation: 3,
    ...shadows.card,
  },
  channelOption: {
    flex: 1,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.pill,
  },
  channelLabel: {fontSize: 14, fontWeight: '800'},
  channelCount: {fontSize: 12, fontWeight: '800'},
  pageTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#6fc6e0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  addBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 12,
  },
  searchbar: {
    backgroundColor: '#111722',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    height: 46,
    marginBottom: spacing.sm,
  },
  searchInput: {
    color: '#FFFFFF',
    fontSize: 13,
    minHeight: 0,
  },
  pillsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 0,
  },
  orderCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderNumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.2)',
  },
  orderNum: {
    color: '#00D2FF',
    fontWeight: '800',
    fontSize: 12,
  },
  typeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  typeBadgeText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardBody: {
    marginBottom: spacing.md,
  },
  clientName: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  orderDate: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  totalBlock: {
    gap: 2,
  },
  totalLabel: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  totalValue: {
    color: '#6fc6e0',
    fontSize: 17,
    fontWeight: '900',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailBtnText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 12,
  },
});
