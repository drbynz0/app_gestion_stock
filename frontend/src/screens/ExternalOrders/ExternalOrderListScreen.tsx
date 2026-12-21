import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, Icon, useTheme, Surface} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {ExternalOrdersStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {StatusBadge} from '@components/StatusBadge';
import {PermissionGate} from '@components/PermissionGate';
import {AppFAB} from '@components/AppFAB';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {externalOrderService} from '@api/services/externalOrderService';
import {ExternalOrder} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {formatMoney} from '@utils/currency';
import {haptics} from '@utils/haptics';
import {useWatched} from '@hooks/useWatched';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {notifySuccess} from '@utils/notifications';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<ExternalOrdersStackParamList, 'ExternalOrderList'>,
  DrawerNavigationProp<DrawerParamList>
>;

export function ExternalOrderListScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [orders, setOrders] = useState<ExternalOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await externalOrderService.list();
      setOrders(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = orders;

  const totalSpent = orders.reduce((sum, o) => sum + (parseFloat(o.total_price) || 0), 0);

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <View style={styles.titleRow}>
          <View>
            <Text
              variant="headlineSmall"
              style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
              Achats Fournisseurs
            </Text>
            <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
              Total achats: {formatMoney(totalSpent)}
            </Text>
          </View>

          <PermissionGate privilege="add_order">
            <Pressable
              onPress={() => navigation.navigate('ExternalOrderForm', {})}
              style={({pressed}) => [styles.addBtn, pressed && {opacity: 0.85}]}>
              <Icon source="plus" size={16} color="#051A11" />
              <Text style={styles.addBtnText}>Nouvelle</Text>
            </Pressable>
          </PermissionGate>
        </View>

      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={6} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="truck-fast-outline"
          title="Aucune commande d'approvisionnement"
          description="Enregistrez votre première commande fournisseur."
          actionLabel="Créer un bon de commande"
          onAction={() => navigation.navigate('ExternalOrderForm', {})}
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
                onEdit={() => navigation.navigate('ExternalOrderDetail', {orderId: item.id})}
                onDelete={async () => {
                  try {
                    await externalOrderService.remove(item.id);
                    notifySuccess('Commande fournisseur supprimée avec succès !');
                    load();
                  } catch {}
                }}
                deleteTitle="Supprimer la commande"
                deleteMessage={`Voulez-vous supprimer la commande fournisseur #${item.order_num} ?`}>
                <GmailListItem
                  avatar={{
                    icon: 'truck-delivery-outline',
                    text: item.supplier_name || String(item.order_num),
                    backgroundColor: 'rgba(165, 94, 234, 0.16)',
                    color: '#A55EEA',
                  }}
                  title={`Commande #${item.order_num}`}
                  timeOrMeta={formattedDate}
                  hasDot={item.status !== 'completed'}
                  dotColor="#A55EEA"
                  subtitle={`Fournisseur: ${item.supplier_name || 'N/A'}`}
                  snippet={`Total d'achat: ${formatMoney(item.total_price)}`}
                  badge={{
                    label: item.status === 'completed' ? 'REÇUE' : item.status === 'pending' ? 'EN ATTENTE' : item.status === 'processing' ? 'EN COURS' : String(item.status).toUpperCase(),
                    color: item.status === 'completed' ? '#6fc6e0' : '#A55EEA',
                    backgroundColor: item.status === 'completed' ? 'rgba(0, 229, 153, 0.14)' : 'rgba(165, 94, 234, 0.14)',
                  }}
                  badge2={{
                    label: formatMoney(item.total_price),
                    color: '#6fc6e0',
                    backgroundColor: '#6fc6e01f',
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('external_order', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('external_order', item.id, `Commande #${item.order_num}`, item.supplier_name || ''),
                    accessibilityLabel: `Favori #${item.order_num}`,
                  }}
                  onPress={() => navigation.navigate('ExternalOrderDetail', {orderId: item.id})}
                />
              </SwipeableRow>
            );
          }}
        />
      )}

      <AppFAB
        privilege="add_order"
        onPress={() => navigation.navigate('ExternalOrderForm', {})}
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
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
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
    borderRadius: radii.md,
    borderWidth: 1,
    height: 46,
  },
  searchInput: {
    fontSize: 13,
    minHeight: 0,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 0,
  },
  orderCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardInner: {
    padding: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderNumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(165, 94, 234, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(165, 94, 234, 0.25)',
  },
  orderNum: {
    color: '#A55EEA',
    fontWeight: '800',
    fontSize: 12,
  },
  cardBody: {
    marginBottom: spacing.md,
  },
  supplierName: {
    fontWeight: '800',
    fontSize: 16,
  },
  orderDate: {
    fontSize: 12,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  totalBlock: {
    gap: 2,
  },
  totalLabel: {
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
