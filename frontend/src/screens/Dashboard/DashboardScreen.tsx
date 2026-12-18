import React, { useCallback, useState } from 'react';
import { View, ScrollView, RefreshControl, FlatList, Pressable, Image, Animated } from 'react-native';
import { Text, Surface, useTheme } from 'react-native-paper';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { DrawerParamList } from '@app-types/navigation';
import { ModernHeader } from '@components/ModernHeader';
import { HeroStockCard } from '@components/HeroStockCard';
import { StockCarouselCard } from '@components/StockCarouselCard';
import { SparklineChart } from '@components/SparklineChart';
import { FloatingBottomNav, TabKey } from '@components/FloatingBottomNav';
import { SkeletonLoader } from '@components/SkeletonLoader';
import { ErrorState } from '@components/ErrorState';
import { productService } from '@api/services/productService';
import { internalOrderService } from '@api/services/internalOrderService';
import { externalOrderService } from '@api/services/externalOrderService';
import { stockService, StockSummary } from '@api/services/stockService';
import { ExternalOrder, InternalOrder, Product, StockMovement } from '@app-types/models';
import { spacing, radii, shadows } from '@theme/theme';
import { s } from './DashboardScreen.styles';
import { formatMoney } from '@utils/currency';
import { useResponsive } from '../../styles/responsive.styles';
import { useReducedMotion } from '@hooks/useReducedMotion';
import { useScrollVisibility } from '@hooks/useScrollVisibility';
import { AppFAB } from '@components/AppFAB';
import { SvgIcon } from '@components/SvgIcon';

type Nav = DrawerNavigationProp<DrawerParamList, 'Dashboard'>;
type TimeRange = '1J' | '1S' | '1M' | '3M' | '6M' | '1A';

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const { horizontalPadding } = useResponsive();
  const reduceMotion = useReducedMotion();
  const metricsEntrance = React.useRef(new Animated.Value(0)).current;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [recentMovements, setRecentMovements] = useState<StockMovement[]>([]);
  const [internalOrders, setInternalOrders] = useState<InternalOrder[]>([]);
  const [externalOrders, setExternalOrders] = useState<ExternalOrder[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [stockSummary, setStockSummary] = useState<StockSummary | null>(null);
  const [selectedRange, setSelectedRange] = useState<TimeRange>('1M');
  const { visible: chromeVisible, onScroll } = useScrollVisibility();

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [prods, orders, supplierOrders, movs, summary] = await Promise.all([
        productService.list(),
        internalOrderService.list().catch(() => []),
        externalOrderService.list().catch(() => []),
        stockService.listMovements().catch(() => []),
        stockService.getSummary().catch(() => null),
      ]);
      setProducts(prods);
      setInternalOrders(orders);
      setExternalOrders(supplierOrders);
      const valuation = summary
        ? summary.total_stock_purchase_value
        : prods.reduce((acc, p) => acc + Number(p.stock || 0) * Number(p.purchase_price ?? p.price ?? 0), 0);
      setTotalValue(valuation);
      setStockSummary(summary);
      setRecentMovements(movs);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  React.useEffect(() => {
    if (loading) return;
    if (reduceMotion) {
      metricsEntrance.setValue(1);
      return;
    }
    metricsEntrance.setValue(0);
    const animation = Animated.timing(metricsEntrance, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
    };
  }, [loading, reduceMotion, metricsEntrance]);

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'Dashboard') return;
    if (tab === 'Products') navigation.navigate('Products');
    if (tab === 'StockMovements') navigation.navigate('StockMovements');
    if (tab === 'Inventories') navigation.navigate('Inventories');
    if (tab === 'More') navigation.openDrawer();
  };

  const featuredProducts = products.slice(0, 6);
  const rangeDays: Record<TimeRange, number> = { '1J': 1, '1S': 7, '1M': 30, '3M': 90, '6M': 180, '1A': 365 };
  const periodDays = rangeDays[selectedRange];
  const cutoff = Date.now() - periodDays * 24 * 60 * 60 * 1000;
  const periodMovements = recentMovements.filter(m => new Date(m.created_at).getTime() >= cutoff);
  const chartBuckets = Array.from({ length: 7 }, (_, index) => {
    const bucketStart = cutoff + (index * periodDays * 24 * 60 * 60 * 1000) / 7;
    const bucketEnd = cutoff + ((index + 1) * periodDays * 24 * 60 * 60 * 1000) / 7;
    return periodMovements
      .filter(m => {
        const time = new Date(m.created_at).getTime();
        return time >= bucketStart && time < bucketEnd;
      })
      .reduce((total, movement) => total + (movement.movement_type === 'ISSUE' ? -movement.quantity : movement.quantity), 0);
  });
  // Chaque point reprÃ©sente le solde cumulÃ© des entrÃ©es/sorties dans la pÃ©riode.
  // Cela Ã©vite les valeurs dÃ©coratives : le tracÃ© Ã©volue uniquement Ã  partir des mouvements rÃ©els.
  const chartValues = chartBuckets.reduce<number[]>((values, movement) => {
    values.push((values[values.length - 1] || 0) + movement);
    return values;
  }, []);
  const netMovement = chartValues[chartValues.length - 1] || 0;
  const metricsEntranceStyle = {
    opacity: metricsEntrance,
    transform: [{ translateY: metricsEntrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  };
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthlySales = internalOrders
    .filter(order => order.status !== 'cancelled' && new Date(order.created_at || order.date).getTime() >= monthStart.getTime())
    .reduce((sum, order) => sum + Number(order.total_price || 0), 0);
  const activeSalesOrders = internalOrders.filter(order => order.status === 'pending' || order.status === 'processing').length;
  const unpaidSales = internalOrders
    .filter(order => order.status !== 'cancelled')
    .reduce((sum, order) => sum + Number(order.remaining_price || 0), 0);
  const activeSupplierOrders = externalOrders.filter(order => order.status === 'pending' || order.status === 'processing').length;
  const priorityProducts = [...products]
    .sort((a, b) => {
      const aThreshold = Number(a.min_stock_threshold ?? 5);
      const bThreshold = Number(b.min_stock_threshold ?? 5);
      const aCritical = a.stock <= aThreshold ? 0 : 1;
      const bCritical = b.stock <= bThreshold ? 0 : 1;
      return aCritical - bCritical || a.stock - b.stock;
    })
    .slice(0, 7);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Header moderne avec profil et notifications */}
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        onIdentityPress={() => navigation.navigate('Profile')}
        onNotificationsPress={() => navigation.navigate('Alerts')}
        useSvgIcons
        showIdentity
        identityVisible={chromeVisible}
        badgeCount={
          stockSummary
            ? stockSummary.out_of_stock_count + stockSummary.low_stock_count
            : products.filter(p => p.stock <= 5).length
        }
      />

      <ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background },]}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
        {/* Carte Hero Solde Global & Actions Rapides */}
        <HeroStockCard
          totalValue={totalValue}
          label="VALORISATION DU STOCK"
          subLabel={stockSummary ? `${stockSummary.total_stock_units} unités en stock` : 'Valorisation au prix d’achat'}
          chartData={chartValues.length > 1 ? chartValues : undefined}
          onReceiptPress={() => navigation.navigate('StockMovements')}
          onIssuePress={() => navigation.navigate('StockMovements')}
          onTransferPress={() => navigation.navigate('StockMovements')}
          onInventoryPress={() => navigation.navigate('Inventories')}
        />

        {/* 3 Cartes de KPI Reelles : En stock, Alerte, Rupture */}
        <Animated.View style={[styles.metricsStack, metricsEntranceStyle]}>
          <View style={styles.kpiRow}>
            <Surface style={[styles.kpiCard, { backgroundColor: 'rgba(0, 229, 153, 0.08)', borderColor: '#6fc6e040' }]} elevation={0}>
              <SvgIcon name="check-circle-outline" size={18} color="#6fc6e0" />
              <Text style={[styles.kpiNum, { color: '#6fc6e0' }]}>
                {stockSummary ? stockSummary.in_stock_count : products.filter(p => p.stock > 5).length}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.colors.onSurfaceVariant }]}>En stock</Text>
            </Surface>

            <Surface style={[styles.kpiCard, { backgroundColor: 'rgba(255, 165, 2, 0.08)', borderColor: 'rgba(255, 165, 2, 0.25)' }]} elevation={0}>
              <SvgIcon name="alert-circle-outline" size={18} color="#FFA502" />
              <Text style={[styles.kpiNum, { color: '#FFA502' }]}>
                {stockSummary ? stockSummary.low_stock_count : products.filter(p => p.stock > 0 && p.stock <= 5).length}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.colors.onSurfaceVariant }]}>Alerte stock</Text>
            </Surface>

            <Surface style={[styles.kpiCard, { backgroundColor: 'rgba(255, 71, 87, 0.08)', borderColor: 'rgba(255, 71, 87, 0.25)' }]} elevation={0}>
              <SvgIcon name="close-circle-outline" size={18} color="#FF4757" />
              <Text style={[styles.kpiNum, { color: '#FF4757' }]}>
                {stockSummary ? stockSummary.out_of_stock_count : products.filter(p => p.stock <= 0).length}
              </Text>
              <Text style={[styles.kpiLabel, { color: theme.colors.onSurfaceVariant }]}>Rupture</Text>
            </Surface>
          </View>
          {/* Indicateurs commerciaux */}
          <View style={styles.businessGrid}>
            <Surface style={[styles.businessCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={0}>
              <View style={styles.businessCardHeading}>
                <SvgIcon name="cash-multiple" size={19} color="#6fc6e0" />
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '700' }}>Ventes du mois</Text>
              </View>
              <Text variant="headlineSmall" style={styles.businessValue}>{formatMoney(monthlySales)}</Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Commandes non annulées depuis le 1er</Text>
            </Surface>
            <Surface style={[styles.businessCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={0}>
              <View style={styles.businessCardHeading}>
                <SvgIcon name="clipboard-text-clock-outline" size={19} color="#4DA3FF" />
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '700' }}>À suivre</Text>
              </View>
              <Text variant="headlineSmall" style={styles.businessValue}>{activeSalesOrders + activeSupplierOrders}</Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{activeSalesOrders} vente{activeSalesOrders !== 1 ? 's' : ''} · {activeSupplierOrders} achat{activeSupplierOrders !== 1 ? 's' : ''} en cours</Text>
            </Surface>
            <Surface style={[styles.businessCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={0}>
              <View style={styles.businessCardHeading}>
                <SvgIcon name="credit-card-clock-outline" size={19} color="#FFA502" />
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '700' }}>Reste à encaisser</Text>
              </View>
              <Text variant="headlineSmall" style={styles.businessValue}>{formatMoney(unpaidSales)}</Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Solde des commandes clients</Text>
            </Surface>
          </View>

          <View style={styles.timeRangeBar}>
            {(['1J', '1S', '1M', '3M', '6M', '1A'] as TimeRange[]).map(r => (
              <Pressable
                key={r}
                onPress={() => setSelectedRange(r)}
                style={[
                  styles.timePill,
                  selectedRange === r && {
                    backgroundColor: theme.colors.surfaceVariant,
                    borderColor: 'rgba(255, 255, 255, 0.12)',
                  },
                ]}>
                <Text
                  variant="labelSmall"
                  style={[
                    styles.timePillText,
                    {
                      color: selectedRange === r ? '#6fc6e0' : theme.colors.onSurfaceVariant,
                      fontWeight: selectedRange === r ? '800' : '600',
                    },
                  ]}>
                  {r}
                </Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {!loading && !error ? (
          <Surface style={[styles.chartCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={0}>
            <View style={styles.chartHeader}>
              <View>
                <Text variant="titleMedium" style={styles.sectionTitle}>Évolution des mouvements</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {periodMovements.length} mouvement{periodMovements.length !== 1 ? 's' : ''} sur {selectedRange} Â· {netMovement > 0 ? '+' : ''}{netMovement} unité{Math.abs(netMovement) !== 1 ? 's' : ''}
                </Text>
              </View>
              <View style={styles.chartLegend}>
                <View style={[styles.legendDot, { backgroundColor: theme.colors.primary }]} />
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Variation nette</Text>
              </View>
            </View>
            <SparklineChart
              data={chartValues}
              color={theme.colors.primary}
              width={300}
              height={92}
              strokeWidth={2.5}
            />
            {periodMovements.length === 0 ? (
              <Text variant="bodySmall" style={styles.chartEmpty}>Aucun mouvement sur cette période.</Text>
            ) : null}
          </Surface>
        ) : null}

        {loading && products.length === 0 ? (
          <View style={{ marginTop: spacing.md }}>
            <SkeletonLoader height={140} borderRadius={radii.lg} style={{ marginBottom: spacing.md }} />
            <SkeletonLoader height={180} borderRadius={radii.lg} />
          </View>
        ) : error ? (
          <ErrorState onRetry={load} />
        ) : (
          <>
            {/* Section Articles Vedettes / En Alerte */}
            <View style={styles.sectionHeader}>
              <View style={styles.rowAlign}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  Stocks à surveiller
                </Text>
                <View >
                  <Text style={styles.liveText}>ACTIF</Text>
                </View>
              </View>
              <Pressable onPress={() => navigation.navigate('Products')}>
                <Text variant="labelMedium" style={{ color: '#6fc6e0', fontWeight: '700' }}>
                  Voir tout
                </Text>
              </Pressable>
            </View>

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={featuredProducts}
              keyExtractor={item => String(item.id)}
              contentContainerStyle={styles.carouselContainer}
              renderItem={({ item }) => (
                <StockCarouselCard
                  product={item}
                  onPress={() => navigation.navigate('Products')}
                />
              )}
            />

            {/* Section Liste de Stock / Watchlist */}
            <View style={[styles.sectionHeader, { marginTop: spacing.lg }]}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                État du stock en temps réel
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {products.length} articles
              </Text>
            </View>

            <Surface
              style={[
                styles.stockListCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outline,
                },
              ]}
              elevation={0}>
              {priorityProducts.map((p, index) => {
                const threshold = Number(p.min_stock_threshold ?? 5);
                const isCritical = p.stock <= threshold;
                const isOutOfStock = p.stock <= 0;
                const color = isOutOfStock ? '#FF4757' : isCritical ? '#FFA502' : '#6fc6e0';
                // Trajectoire reelle du produit calculee depuis le journal des mouvements recents
                const prodMovements = recentMovements.filter(m => m.product.id === p.id);
                const sparkData = prodMovements.length > 0
                  ? prodMovements.slice(-6).map(m => m.movement_type === 'ISSUE' ? Math.max(0, p.stock - m.quantity) : p.stock + m.quantity)
                  : [p.stock, p.stock];

                return (
                  <Pressable
                    key={p.id}
                    onPress={() => navigation.navigate('Products')}
                    style={({ pressed }) => [
                      styles.stockRow,
                      index > 0 && styles.stockRowBorder,
                      pressed && { backgroundColor: 'rgba(255, 255, 255, 0.03)' },
                    ]}>
                    <View style={styles.stockRowLeft}>
                      {p.images && p.images.length > 0 && p.images[0].image ? (
                        <Image
                          source={{ uri: p.images[0].image }}
                          style={[styles.productAvatar, { backgroundColor: theme.colors.surfaceVariant }]}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={[styles.productAvatar, { backgroundColor: theme.colors.surfaceVariant }]}>
                          <Text style={styles.productAvatarText}>
                            {p.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <Text variant="titleSmall" numberOfLines={1} style={{ fontWeight: '800' }}>
                          {p.name}
                        </Text>
                        <Text variant="bodySmall" style={{ opacity: 0.5, fontSize: 11 }}>
                          {p.marque || 'Général'} · Réf: {p.code}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.stockRowCenter}>
                      <SparklineChart
                        data={sparkData}
                        color={color}
                        width={68}
                        height={24}
                        strokeWidth={1.8}
                        showGradient={false}
                      />
                    </View>

                    <View style={styles.stockRowRight}>
                      <Text variant="titleSmall" style={{ fontWeight: '800' }}>
                        {formatMoney(p.price)}
                      </Text>
                      <Text
                        variant="labelSmall"
                        style={{
                          color,
                          fontWeight: '800',
                          fontSize: 10,
                        }}>
                        {isOutOfStock ? 'Rupture' : isCritical ? `${p.stock} · seuil ${threshold}` : `${p.stock} unités`}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </Surface>

            <View style={[styles.sectionHeader, { marginTop: spacing.lg }]}>
              <Text variant="titleMedium" style={styles.sectionTitle}>Derniers mouvements</Text>
              <Pressable onPress={() => navigation.navigate('StockMovements')}>
                <Text variant="labelMedium" style={{ color: '#6fc6e0', fontWeight: '700' }}>Tout voir</Text>
              </Pressable>
            </View>
            <Surface style={[styles.stockListCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline, marginBottom: 100 }]} elevation={0}>
              {recentMovements.slice(0, 5).map((movement, index) => {
                const isIssue = movement.movement_type === 'ISSUE';
                const movementColor = isIssue ? '#FFA502' : '#6fc6e0';
                const movementSign = movement.movement_type === 'RECEIPT' ? '+' : isIssue ? '−' : '';
                const movementLabel: Record<string, string> = {
                  RECEIPT: 'Entrée', ISSUE: 'Sortie', TRANSFER: 'Transfert', ADJUSTMENT: 'Ajustement', INVENTORY: 'Inventaire',
                };
                return (
                  <View key={movement.id} style={[styles.movementRow, index > 0 && styles.stockRowBorder]}>
                    <View style={[styles.movementIcon, { backgroundColor: `${movementColor}18` }]}>
                      <SvgIcon name={isIssue ? 'arrow-top-right' : movement.movement_type === 'TRANSFER' ? 'swap-horizontal' : 'arrow-bottom-left'} size={18} color={movementColor} />
                    </View>
                    <View style={styles.movementDetails}>
                      <Text variant="titleSmall" numberOfLines={1} style={{ fontWeight: '700' }}>{movement.product.name}</Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {movementLabel[movement.movement_type] || movement.movement_type} · {new Date(movement.created_at).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text variant="titleSmall" style={{ color: movementColor, fontWeight: '800' }}>{movementSign}{movement.quantity}</Text>
                  </View>
                );
              })}
              {recentMovements.length === 0 && <Text style={styles.noMovements}>Aucun mouvement enregistré.</Text>}
            </Surface>
          </>
        )}
      </ScrollView>

      <AppFAB
        icon="robot-outline"
        useSvgIcon
        backgroundColor={theme.colors.surface}
        color="#6fc6e0"
        visible={chromeVisible}
        animateVisibility
        onPress={() => navigation.navigate('Assistant')}
      />

      {/* Floating Island Bottom Navigation Dock */}
      <FloatingBottomNav activeTab="Dashboard" onTabPress={handleTabPress} visible={chromeVisible} useSvgIcons />
    </View>
  );
}

const styles = s;
