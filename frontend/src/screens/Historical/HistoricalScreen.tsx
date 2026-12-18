import React, { useCallback, useEffect, useState, useRef } from 'react';
import { Alert, View, StyleSheet, FlatList, RefreshControl, Pressable, Animated, PanResponder } from 'react-native';
import { Text, Surface, useTheme, Icon } from 'react-native-paper';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { DrawerParamList } from '@app-types/navigation';
import { ModernHeader } from '@components/ModernHeader';
import { EmptyState } from '@components/EmptyState';
import { SkeletonList } from '@components/SkeletonLoader';
import { FloatingBottomNav, TabKey } from '@components/FloatingBottomNav';
import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog';
import { GmailListItem } from '@components/GmailListItem';
import { historicalService } from '@api/services/historicalService';
import { Historical } from '@app-types/models';
import { spacing, radii, shadows } from '@theme/theme';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useWatched } from '@hooks/useWatched';
import { useScrollVisibility } from '@hooks/useScrollVisibility';
import { FilterMenuButton } from '@components/FilterMenuButton';

type Nav = DrawerNavigationProp<DrawerParamList, 'Historical'>;

const ACTION_ICON: Record<string, string> = {
  create: 'plus-circle-outline',
  update: 'pencil-outline',
  delete: 'trash-can-outline',
  login: 'login-variant',
  logout: 'logout-variant',
  stock: 'package-variant',
  order: 'clipboard-text-outline',
  payment: 'cash-check',
  delivery: 'truck-delivery-outline',
};

const ACTION_COLOR: Record<string, string> = {
  create: '#6fc6e0',
  update: '#00D2FF',
  delete: '#FF4757',
  login: '#FFA502',
  logout: '#94A3B8',
  stock: '#A78BFA',
  order: '#00D2FF',
  payment: '#6fc6e0',
  delivery: '#FFA502',
};

function getActionType(icon?: string, description?: string): string {
  const key = `${icon || ''} ${description || ''}`.toLowerCase();
  if (key.includes('delete') || key.includes('supprim') || key.includes('remove')) return 'delete';
  if (key.includes('update') || key.includes('modif') || key.includes('edit')) return 'update';
  if (key.includes('paiement') || key.includes('payment') || key.includes('règlement') || key.includes('reglement') || key.includes('facture')) return 'payment';
  if (key.includes('livraison') || key.includes('delivery')) return 'delivery';
  if (key.includes('commande') || key.includes('order') || key.includes('cart')) return 'order';
  if (key.includes('stock') || key.includes('mouvement') || key.includes('inventaire')) return 'stock';
  return 'create';
}

function matchesFilter(entry: Historical, filter: string): boolean {
  if (filter === 'all') return true;
  const desc = (entry.description || '').toLowerCase();
  const icon = (entry.icon || '').toLowerCase();
  const key = `${desc} ${icon}`;

  if (filter === 'create') {
    return (
      key.includes('créé') ||
      key.includes('creation') ||
      key.includes('ajout') ||
      key.includes('plus-circle') ||
      key.includes('account-plus')
    );
  }
  if (filter === 'update') {
    return (
      key.includes('modifi') ||
      key.includes('edit') ||
      key.includes('pencil') ||
      key.includes('account-edit') ||
      key.includes('mis à jour')
    );
  }
  if (filter === 'delete') {
    return (
      key.includes('supprim') ||
      key.includes('delete') ||
      key.includes('trash') ||
      key.includes('account-remove')
    );
  }
  if (filter === 'order') {
    return key.includes('commande') || key.includes('order') || key.includes('cart') || key.includes('clipboard');
  }
  if (filter === 'payment') {
    return (
      key.includes('règlement') ||
      key.includes('reglement') ||
      key.includes('paiement') ||
      key.includes('payment') ||
      key.includes('facture') ||
      key.includes('cash')
    );
  }
  if (filter === 'delivery') {
    return (
      key.includes('livraison') ||
      key.includes('bon de livraison') ||
      key.includes('delivery') ||
      key.includes('truck')
    );
  }
  if (filter === 'client') {
    return key.includes('client') || key.includes('particulier') || key.includes('account');
  }
  if (filter === 'stock') {
    return (
      key.includes('stock') ||
      key.includes('mouvement') ||
      key.includes('inventaire') ||
      key.includes('package')
    );
  }
  return true;
}

const FILTERS = [
  { label: 'Tout', value: 'all' },
  { label: 'Créations', value: 'create' },
  { label: 'Modifications', value: 'update' },
  { label: 'Suppressions', value: 'delete' },
  { label: 'Commandes', value: 'order' },
  { label: 'Règlements & Factures', value: 'payment' },
  { label: 'Livraisons', value: 'delivery' },
  { label: 'Clients', value: 'client' },
  { label: 'Stock', value: 'stock' },
];

interface SwipeableCardProps {
  children: React.ReactNode;
  onSwipeDelete: () => void;
  disabled?: boolean;
  isFirst: boolean;
  isLast: boolean;
}

function SwipeableHistoryCard({ children, onSwipeDelete, disabled, isFirst, isLast }: SwipeableCardProps) {
  const pan = useRef(new Animated.ValueXY()).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (disabled) return false;
        // Détecte un glissement horizontal prédominant vers la gauche
        return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          // Permet de glisser vers la gauche jusqu'à -100px max avec résistance
          const clampedX = Math.max(gestureState.dx, -120);
          pan.setValue({ x: clampedX, y: 0 });
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -65) {
          // Seuil franchi : déclenche la confirmation de suppression avec avertissement
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
          onSwipeDelete();
        } else {
          // Retour élastique à la position initiale
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      },
    }),
  ).current;

  return (
    <View style={[
      styles.swipeContainer,
      {
        borderTopLeftRadius: isFirst ? radii.md : 0,
        borderTopRightRadius: isFirst ? radii.md : 0,
        borderBottomLeftRadius: isLast ? radii.md : 0,
        borderBottomRightRadius: isLast ? radii.md : 0,
      },
    ]}>
      {/* Arrière-plan rouge swipe-to-delete */}
      <View style={styles.swipeBackground}>
        <Icon source="trash-can-outline" size={20} color="#FFFFFF" />
        <Text style={styles.swipeDeleteText}>Supprimer</Text>
      </View>
      <Animated.View
        style={{ transform: [{ translateX: pan.x }] }}
        {...panResponder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

export function HistoricalScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<DrawerParamList, 'Historical'>>();
  const theme = useTheme();
  const { visible: chromeVisible, onScroll } = useScrollVisibility();
  const [entries, setEntries] = useState<Historical[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState(route.params?.searchQuery || '');
  useEffect(() => { if (route.params?.searchQuery) setSearchQuery(route.params.searchQuery); }, [route.params?.searchQuery]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<Historical | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { isWatching, toggle: toggleWatch } = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEntries(await historicalService.list());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (entry: Historical) => {
    setDeleteError(null);
    setEntryToDelete(entry);
  };

  const deleteEntry = async () => {
    if (!entryToDelete) return;
    setDeletingId(entryToDelete.id);
    setDeleteError(null);
    try {
      await historicalService.remove(entryToDelete.id);
      setEntries(current => current.filter(item => item.id !== entryToDelete.id));
      setEntryToDelete(null);
    } catch {
      setDeleteError("L'événement n'a pas pu être archivé. Actualisez puis réessayez.");
    } finally {
      setDeletingId(null);
    }
  };

  /* Legacy native alert kept below only for source-history compatibility. */
  const legacyConfirmDelete = (entry: Historical) => {
    Alert.alert(
      'Supprimer cet événement ?',
      'Cette entrée sera retirée de l’historique de traçabilité. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            setDeletingId(entry.id);
            try {
              await historicalService.remove(entry.id);
              setEntries(current => current.filter(item => item.id !== entry.id));
            } catch {
              Alert.alert('Suppression impossible', "L'événement n'a pas pu être supprimé. Actualisez l'historique puis réessayez.");
            } finally {
              setDeletingId(null);
            }
          }
        },
      ],
    );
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

  const filtered = entries
    .filter(e => matchesFilter(e, filter))
    .filter(e =>
      !searchQuery ||
      (e.description || '').toLowerCase().includes(searchQuery.toLowerCase()),
    );

  const todayStr = format(new Date(), 'eeee d MMMM yyyy', { locale: fr });

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Historique"
        onBack={() => navigation.navigate('GlobalSearch')}
      />

      <View style={[styles.headerWrap, { backgroundColor: theme.colors.background }]}>
        <View>
          <Text variant="headlineSmall" style={[styles.pageTitle, { color: theme.colors.onSurface }]}>
            Historique
          </Text>
          <Text style={[styles.pageSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {todayStr}
          </Text>
        </View>
        <Surface style={[styles.countBadge, { backgroundColor: 'rgba(0,229,153,0.12)' }]} elevation={0}>
          <Text style={styles.countText}>{entries.length} événements</Text>
        </Surface>
      </View>

      {/* Filtres */}
      <View style={styles.filterRow}>
        <FilterMenuButton
          icon="filter-variant"
          accessibilityLabel="Filtrer l’historique"
          value={filter}
          options={FILTERS}
          onSelect={v => setFilter(String(v))}
        />
      </View>

      {loading ? (
        <View style={{ padding: spacing.md }}>
          <SkeletonList count={6} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="history"
          title="Aucune activité"
          description="Les actions effectuées dans l'application s'afficheront ici."
        />
      ) : (
        <FlatList
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={e => String(e.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} tintColor="#6fc6e0" colors={['#6fc6e0']} />
          }
          renderItem={({ item, index }) => {
            const actionType = getActionType(item.icon, item.description);
            const color = ACTION_COLOR[actionType] || '#6fc6e0';
            const iconName = item.icon || ACTION_ICON[actionType] || 'information-outline';
            const dt = new Date(item.timestamp);
            const timeStr = format(dt, 'HH:mm');
            const dateStr = format(dt, 'dd MMM', { locale: fr });
            const isToday = format(dt, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

            const actionLabel = actionType === 'create'
              ? 'Création'
              : actionType === 'delete'
                ? 'Suppression'
                : actionType === 'update'
                  ? 'Modification'
                  : actionType === 'order'
                    ? 'Commande'
                    : actionType === 'stock'
                      ? 'Stock'
                      : 'Activité';

            return (
              <SwipeableHistoryCard
                onSwipeDelete={() => confirmDelete(item)}
                disabled={deletingId === item.id}
                isFirst={index === 0}
                isLast={index === filtered.length - 1}>
                <GmailListItem
                  avatar={{
                    icon: iconName,
                    backgroundColor: `${color}20`,
                    color: color,
                  }}
                  title={actionLabel}
                  timeOrMeta={isToday ? timeStr : `${dateStr} ${timeStr}`}
                  hasDot={isToday}
                  dotColor={color}
                  subtitle={item.description}
                  snippet={`Traçabilité audit · ${isToday ? "Aujourd'hui" : dateStr}`}
                  badge={{
                    label: actionType.toUpperCase(),
                    color: color,
                    backgroundColor: `${color}18`,
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('historical', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('historical', item.id, item.description || actionLabel, actionType),
                    accessibilityLabel: 'Marquer cet événement',
                  }}
                  onPress={() => { }}
                />
              </SwipeableHistoryCard>
            );
          }}
        />
      )}

      <FloatingBottomNav activeTab="Dashboard" onTabPress={handleTabPress} visible={chromeVisible} />
      <ConfirmDeleteDialog visible={!!entryToDelete} title="Archiver cet événement ?" description="L’événement disparaîtra de l’historique courant mais restera conservé pour la traçabilité." loading={deletingId !== null} error={deleteError} onCancel={() => { if (!deletingId) setEntryToDelete(null); }} onConfirm={deleteEntry} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  pageTitle: { fontWeight: '900', letterSpacing: -0.5 },
  pageSubtitle: { opacity: 0.6, fontSize: 12, marginTop: 2, textTransform: 'capitalize' },
  countBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(0,229,153,0.25)',
  },
  countText: { fontSize: 12, fontWeight: '700', color: '#6fc6e0' },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: 2,
    paddingBottom: spacing.xxl,
  },
  searchbar: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radii.md,
    elevation: 0,
  },
  list: { padding: spacing.md, paddingBottom: 16, gap: 0, alignItems: 'stretch', marginBottom: 100 },
  timelineRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-start' },
  timelineLeft: { width: 28, alignItems: 'center', marginRight: 10 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 14,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 4,
  },
  line: {
    width: 1.5,
    flex: 1,
    marginTop: 4,
    marginBottom: -4,
  },
  card: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  description: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  time: { fontWeight: '800', fontSize: 13 },
  date: { fontSize: 10, marginTop: 1 },
  swipeContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: radii.md,
  },
  swipeBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 71, 87, 0.9)',
    borderRadius: radii.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingRight: 16,
    gap: 6,
  },
  swipeDeleteText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
});
