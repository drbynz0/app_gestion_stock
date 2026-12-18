import React, {useCallback, useMemo, useState} from 'react';
import {Animated, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {Icon, Surface, Text, useTheme} from 'react-native-paper';
import type {MD3Theme} from 'react-native-paper';
import Svg, {Circle, G, Rect, Text as SvgText} from 'react-native-svg';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ExternalOrder, InternalOrder, Product} from '@app-types/models';
import {ModernHeader} from '@components/ModernHeader';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {SparklineChart} from '@components/SparklineChart';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {internalOrderService} from '@api/services/internalOrderService';
import {productService} from '@api/services/productService';
import {stockService, StockSummary} from '@api/services/stockService';
import {formatMoney} from '@utils/currency';
import {radii, spacing} from '@theme/theme';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {externalOrderService} from '@api/services/externalOrderService';

type Navigation = DrawerNavigationProp<DrawerParamList, 'Statistics'>;
type Period = '7d' | '30d' | '12m';
type Bucket = {label: string; start: Date; end: Date};

const PERIODS: {value: Period; label: string}[] = [
  {value: '7d', label: '7 jours'},
  {value: '30d', label: '30 jours'},
  {value: '12m', label: '12 mois'},
];

function makeBuckets(period: Period, now: Date): Bucket[] {
  if (period === '12m') {
    return Array.from({length: 12}, (_, index) => {
      const start = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return {label: start.toLocaleDateString('fr-FR', {month: 'short'}), start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1)};
    });
  }

  const count = period === '7d' ? 7 : 5;
  const daysPerBucket = period === '7d' ? 1 : 6;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({length: count}, (_, index) => {
    const end = new Date(today);
    end.setDate(today.getDate() + 1 - (count - index - 1) * daysPerBucket);
    const start = new Date(end);
    start.setDate(end.getDate() - daysPerBucket);
    const label = period === '7d'
      ? start.toLocaleDateString('fr-FR', {weekday: 'short'})
      : `S${index + 1}`;
    return {label, start, end};
  });
}

export function StatisticsScreen() {
  const navigation = useNavigation<Navigation>();
  const theme = useTheme();
  const {width} = useWindowDimensions();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const reduceMotion = useReducedMotion();
  const [period, setPeriod] = useState<Period>('7d');
  const [orders, setOrders] = useState<InternalOrder[]>([]);
  const [supplierOrders, setSupplierOrders] = useState<ExternalOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockSummary, setStockSummary] = useState<StockSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [sales, purchases, catalog, summary] = await Promise.all([
        internalOrderService.list(),
        externalOrderService.list().catch(() => []),
        productService.list(),
        stockService.getSummary().catch(() => null),
      ]);
      setOrders(sales);
      setSupplierOrders(purchases);
      setProducts(catalog);
      setStockSummary(summary);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const now = new Date();
  const buckets = useMemo(() => makeBuckets(period, now), [period]);
  const periodStart = buckets[0].start.getTime();
  const periodEnd = buckets[buckets.length - 1].end.getTime();
  const periodAllOrders = orders.filter(order => {
    const date = new Date(order.created_at || order.date).getTime();
    return date >= periodStart && date < periodEnd;
  });
  const periodOrders = periodAllOrders.filter(order => order.status === 'completed' || order.status === 'toPay');
  const periodSupplierOrders = supplierOrders.filter(order => {
    const date = new Date(order.created_at || order.date).getTime();
    return (order.status === 'completed' || order.status === 'toPay') && date >= periodStart && date < periodEnd;
  });
  const sales = periodOrders.reduce((total, order) => total + Number(order.total_price || 0), 0);
  const purchases = periodSupplierOrders.reduce((total, order) => total + Number(order.total_price || 0), 0);
  const averageOrder = periodOrders.length ? sales / periodOrders.length : 0;
  const outstanding = periodOrders.reduce((total, order) => total + Number(order.remaining_price || 0), 0);
  const productsById = new Map(products.map(product => [product.id, product]));
  const costSummary = periodOrders.reduce((summary, order) => {
    order.items?.forEach(item => {
      const quantity = Number(item.quantity || 0);
      summary.totalUnits += quantity;
      const product = item.product ? productsById.get(Number(item.product)) : undefined;
      const unitCost = Number(product?.purchase_price || 0);
      if (unitCost > 0) {
        summary.cost += quantity * unitCost;
        summary.revenue += quantity * Number(item.price || 0);
        summary.costedUnits += quantity;
      }
    });
    return summary;
  }, {cost: 0, revenue: 0, costedUnits: 0, totalUnits: 0});
  const estimatedMargin = costSummary.revenue - costSummary.cost;
  const salesTrend = buckets.map(bucket => periodOrders
    .filter(order => {
      const date = new Date(order.created_at || order.date).getTime();
      return date >= bucket.start.getTime() && date < bucket.end.getTime();
    })
    .reduce((total, order) => total + Number(order.total_price || 0), 0));
  const purchaseTrend = buckets.map(bucket => periodSupplierOrders
    .filter(order => {
      const date = new Date(order.created_at || order.date).getTime();
      return date >= bucket.start.getTime() && date < bucket.end.getTime();
    })
    .reduce((total, order) => total + Number(order.total_price || 0), 0));
  const bestProducts = periodOrders.reduce<Record<string, {quantity: number; revenue: number}>>((summary, order) => {
    order.items?.forEach(item => {
      const name = item.product_name || item.product_ref || 'Produit';
      const row = summary[name] || {quantity: 0, revenue: 0};
      row.quantity += Number(item.quantity || 0);
      row.revenue += Number(item.quantity || 0) * Number(item.price || 0);
      summary[name] = row;
    });
    return summary;
  }, {});
  const topProducts = Object.entries(bestProducts)
    .map(([name, values]) => ({name, ...values}))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);
  const maxQuantity = Math.max(1, ...topProducts.map(product => product.quantity));
  const activeOrders = periodAllOrders.filter(order => order.status === 'pending' || order.status === 'processing').length;
  const statusLabels: Record<string, string> = {
    completed: 'Terminées', toPay: 'À régler', processing: 'En cours', pending: 'En attente', cancelled: 'Annulées',
  };
  const statusColors: Record<string, string> = {
    completed: theme.colors.primary, toPay: '#FFA502', processing: theme.colors.secondary,
    pending: theme.colors.onSurfaceVariant, cancelled: theme.colors.error,
  };
  const statusBreakdown = ['completed', 'toPay', 'processing', 'pending', 'cancelled'].map(status => ({
    status,
    label: statusLabels[status],
    color: statusColors[status],
    value: periodAllOrders.filter(order => order.status === status).length,
  })).filter(item => item.value > 0);
  const alertsCount = products.filter(product => product.stock <= Number(product.min_stock_threshold ?? 5)).length;
  const chartWidth = Math.max(160, Math.min(width - 72, 1000));

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'Dashboard') navigation.navigate('Dashboard');
    if (tab === 'Products') navigation.navigate('Products');
    if (tab === 'StockMovements') navigation.navigate('StockMovements');
    if (tab === 'Inventories') navigation.navigate('Inventories');
    if (tab === 'More') navigation.openDrawer();
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        onNotificationsPress={() => navigation.navigate('Alerts')}
        badgeCount={stockSummary ? stockSummary.low_stock_count + stockSummary.out_of_stock_count : alertsCount}
      />
      {loading && orders.length === 0 && !error ? (
        <View style={styles.loading}><SkeletonList count={4} /></View>
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        >
          <AnimatedEntrance delayIndex={0} reduceMotion={reduceMotion}>
          <View style={{gap: spacing.md}}>
          <View style={styles.titleRow}>
            <View>
              <Text variant="headlineSmall" style={[styles.title, {color: theme.colors.onSurface}]}>Statistiques</Text>
              <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>Vue d’ensemble de votre activité</Text>
            </View>
            <Icon source="chart-box-outline" size={27} color={theme.colors.primary} />
          </View>

          <View style={styles.periodRow}>
            {PERIODS.map(option => {
              const selected = period === option.value;
              return (
                <Text
                  key={option.value}
                  onPress={() => setPeriod(option.value)}
                  accessibilityRole="button"
                  accessibilityState={{selected}}
                  style={[
                    styles.periodPill,
                    {backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surface, color: selected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant},
                  ]}
                >{option.label}</Text>
              );
            })}
          </View>

          </View>
          </AnimatedEntrance>

          <AnimatedEntrance delayIndex={1} reduceMotion={reduceMotion}>
          <View style={styles.metricGrid}>
            <MetricCard title="Ventes" value={formatMoney(sales)} icon="cash-multiple" theme={theme} />
            <MetricCard title="Achats fournisseurs" value={formatMoney(purchases)} icon="truck-delivery-outline" theme={theme} />
            <MetricCard
              title="Marge brute estimée"
              value={costSummary.costedUnits ? formatMoney(estimatedMargin) : '—'}
              detail={costSummary.costedUnits ? `${costSummary.costedUnits}/${costSummary.totalUnits} unités valorisées` : 'Renseignez les prix d’achat produits'}
              icon="finance"
              theme={theme}
            />
            <MetricCard title="Commandes" value={String(periodOrders.length)} icon="receipt" theme={theme} />
            <MetricCard title="Panier moyen" value={formatMoney(averageOrder)} icon="cart-outline" theme={theme} />
            <MetricCard title="À encaisser" value={formatMoney(outstanding)} icon="credit-card-clock-outline" theme={theme} />
          </View>

          </AnimatedEntrance>
          <AnimatedEntrance delayIndex={2} reduceMotion={reduceMotion}>
          <Surface style={[styles.panel, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
            <View style={styles.panelHeading}>
              <View>
                <Text variant="titleMedium" style={styles.panelTitle}>Évolution des ventes</Text>
                <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>{periodOrders.length} commande{periodOrders.length !== 1 ? 's' : ''} comptabilisée{periodOrders.length !== 1 ? 's' : ''}</Text>
              </View>
              <Icon source="chart-areaspline" size={22} color={theme.colors.primary} />
            </View>
            {salesTrend.length > 1 && salesTrend.some(value => value > 0) ? (
              <SparklineChart data={salesTrend} color={theme.colors.primary} width={chartWidth} height={150} strokeWidth={3} />
            ) : (
              <View style={styles.chartEmpty}>
                <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant}}>Aucune vente sur cette période</Text>
              </View>
            )}
            <View style={styles.axisLabels}>
              {buckets.map(bucket => <Text key={bucket.label} numberOfLines={1} style={[styles.axisLabel, {color: theme.colors.onSurfaceVariant}]}>{bucket.label}</Text>)}
            </View>
            <Text variant="bodySmall" style={[styles.note, {color: theme.colors.onSurfaceVariant}]}>Commandes terminées ou en attente de paiement</Text>
          </Surface>
          </AnimatedEntrance>

          <AnimatedEntrance delayIndex={3} reduceMotion={reduceMotion}>
            <Surface style={[styles.panel, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
              <View style={styles.panelHeading}>
                <View>
                  <Text variant="titleMedium" style={styles.panelTitle}>Ventes et achats par période</Text>
                  <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>Comparaison des montants enregistrés</Text>
                </View>
                <Icon source="chart-bar" size={22} color={theme.colors.primary} />
              </View>
              <ComparisonBarChart
                labels={buckets.map(bucket => bucket.label)}
                firstValues={salesTrend}
                secondValues={purchaseTrend}
                width={chartWidth}
                height={158}
                firstColor={theme.colors.primary}
                secondColor={theme.colors.secondary}
                labelColor={theme.colors.onSurfaceVariant}
              />
              <View style={styles.chartLegend}>
                <LegendItem color={theme.colors.primary} label="Ventes" labelColor={theme.colors.onSurfaceVariant} />
                <LegendItem color={theme.colors.secondary} label="Achats" labelColor={theme.colors.onSurfaceVariant} />
              </View>
            </Surface>
          </AnimatedEntrance>

          <AnimatedEntrance delayIndex={4} reduceMotion={reduceMotion}>
            <Surface style={[styles.panel, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
              <View style={styles.panelHeading}>
                <View>
                  <Text variant="titleMedium" style={styles.panelTitle}>État des commandes</Text>
                  <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>{periodAllOrders.length} commande{periodAllOrders.length !== 1 ? 's' : ''} sur la période</Text>
                </View>
                <Icon source="chart-donut" size={22} color={theme.colors.primary} />
              </View>
              {statusBreakdown.length ? (
                <View style={styles.donutLayout}>
                  <StatusDonut data={statusBreakdown} size={142} trackColor={theme.colors.surfaceVariant} centerColor={theme.colors.onSurface} secondaryColor={theme.colors.onSurfaceVariant} />
                  <View style={styles.statusLegend}>
                    {statusBreakdown.map(item => (
                      <LegendItem key={item.status} color={item.color} label={item.label} value={String(item.value)} labelColor={theme.colors.onSurfaceVariant} valueColor={theme.colors.onSurface} />
                    ))}
                  </View>
                </View>
              ) : (
                <Text variant="bodyMedium" style={[styles.emptyText, {color: theme.colors.onSurfaceVariant}]}>Aucune commande sur la période sélectionnée.</Text>
              )}
            </Surface>
          </AnimatedEntrance>

          <AnimatedEntrance delayIndex={5} reduceMotion={reduceMotion}>
          <Surface style={[styles.panel, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
            <View style={styles.panelHeading}>
              <View>
                <Text variant="titleMedium" style={styles.panelTitle}>Produits les plus vendus</Text>
                <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>Classés par unités vendues</Text>
              </View>
              <Icon source="podium-gold" size={22} color={theme.colors.primary} />
            </View>
            {topProducts.length ? topProducts.map((product, index) => (
              <View key={product.name} style={styles.productRow}>
                <View style={[styles.rank, {backgroundColor: theme.colors.surfaceVariant}]}>
                  <Text style={{color: theme.colors.onSurfaceVariant, fontWeight: '800'}}>{index + 1}</Text>
                </View>
                <View style={styles.productInfo}>
                  <View style={styles.productMeta}>
                    <Text numberOfLines={1} style={[styles.productName, {color: theme.colors.onSurface}]}>{product.name}</Text>
                    <Text style={[styles.productQuantity, {color: theme.colors.onSurfaceVariant}]}>{product.quantity} u.</Text>
                  </View>
                  <View style={[styles.barTrack, {backgroundColor: theme.colors.surfaceVariant}]}>
                    <View style={[styles.barFill, {backgroundColor: theme.colors.primary, width: `${Math.max(4, (product.quantity / maxQuantity) * 100)}%`}]} />
                  </View>
                </View>
                <Text style={[styles.productRevenue, {color: theme.colors.onSurface}]}>{formatMoney(product.revenue)}</Text>
              </View>
            )) : (
              <Text variant="bodyMedium" style={[styles.emptyText, {color: theme.colors.onSurfaceVariant}]}>Les produits vendus apparaîtront ici pour la période choisie.</Text>
            )}
          </Surface>

          </AnimatedEntrance>
          <AnimatedEntrance delayIndex={6} reduceMotion={reduceMotion}>
          <View style={styles.footerMetrics}>
            <Surface style={[styles.footerCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
              <Icon source="package-variant-closed" size={20} color={theme.colors.primary} />
              <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>Valeur du stock</Text>
              <Text variant="titleMedium" style={styles.footerValue}>{formatMoney(stockSummary?.total_stock_purchase_value ?? 0)}</Text>
            </Surface>
            <Surface style={[styles.footerCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
              <Icon source="alert-outline" size={20} color={theme.colors.error} />
              <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>Produits à surveiller</Text>
              <Text variant="titleMedium" style={styles.footerValue}>{alertsCount}</Text>
            </Surface>
            <Surface style={[styles.footerCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
              <Icon source="clipboard-text-clock-outline" size={20} color={theme.colors.secondary} />
              <Text variant="labelMedium" style={{color: theme.colors.onSurfaceVariant}}>Commandes à traiter</Text>
              <Text variant="titleMedium" style={styles.footerValue}>{activeOrders}</Text>
            </Surface>
          </View>
          </AnimatedEntrance>
        </ScrollView>
      )}
      <FloatingBottomNav activeTab="Statistics" onTabPress={handleTabPress} visible={chromeVisible} />
    </View>
  );
}

function AnimatedEntrance({children, delayIndex, reduceMotion}: {children: React.ReactNode; delayIndex: number; reduceMotion: boolean}) {
  const progress = React.useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  React.useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      delay: delayIndex * 45,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delayIndex, progress, reduceMotion]);

  return (
    <Animated.View style={{
      opacity: progress,
      transform: [{translateY: progress.interpolate({inputRange: [0, 1], outputRange: [10, 0]})}],
    }}>
      {children}
    </Animated.View>
  );
}

function ComparisonBarChart({
  labels, firstValues, secondValues, width, height, firstColor, secondColor, labelColor,
}: {
  labels: string[];
  firstValues: number[];
  secondValues: number[];
  width: number;
  height: number;
  firstColor: string;
  secondColor: string;
  labelColor: string;
}) {
  const maxValue = Math.max(1, ...firstValues, ...secondValues);
  const plotHeight = height - 24;
  const groupWidth = width / Math.max(1, labels.length);
  const barWidth = Math.min(15, groupWidth * 0.28);

  return (
    <Svg width={width} height={height}>
      {labels.map((label, index) => {
        const center = groupWidth * index + groupWidth / 2;
        const firstHeight = (firstValues[index] / maxValue) * (plotHeight - 8);
        const secondHeight = (secondValues[index] / maxValue) * (plotHeight - 8);
        return (
          <G key={`${label}-${index}`}>
            <Rect x={center - barWidth - 1} y={plotHeight - firstHeight} width={barWidth} height={Math.max(1, firstHeight)} rx={3} fill={firstColor} />
            <Rect x={center + 1} y={plotHeight - secondHeight} width={barWidth} height={Math.max(1, secondHeight)} rx={3} fill={secondColor} />
            <SvgText x={center} y={height - 5} fill={labelColor} fontSize={9} textAnchor="middle">{label}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function StatusDonut({data, size, trackColor, centerColor, secondaryColor}: {
  data: {label: string; color: string; value: number}[];
  size: number;
  trackColor: string;
  centerColor: string;
  secondaryColor: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const strokeWidth = 18;
  const radius = (size - strokeWidth - 4) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
      {data.map(item => {
        const segment = (item.value / total) * circumference;
        const currentOffset = offset;
        offset += segment;
        return (
          <Circle
            key={item.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={item.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${segment} ${circumference - segment}`}
            strokeDashoffset={-currentOffset}
          />
        );
      })}
      <SvgText x={size / 2} y={size / 2 - 1} fill={centerColor} fontSize={25} fontWeight="700" textAnchor="middle">{total}</SvgText>
      <SvgText x={size / 2} y={size / 2 + 17} fill={secondaryColor} fontSize={10} textAnchor="middle">commandes</SvgText>
    </Svg>
  );
}

function LegendItem({color, label, value, labelColor, valueColor}: {color: string; label: string; value?: string; labelColor: string; valueColor?: string}) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, {backgroundColor: color}]} />
      <Text numberOfLines={1} style={[styles.legendLabel, {color: labelColor}]}>{label}</Text>
      {value !== undefined && <Text style={[styles.legendValue, {color: valueColor || labelColor}]}>{value}</Text>}
    </View>
  );
}

function MetricCard({title, value, detail, icon, theme}: {title: string; value: string; detail?: string; icon: string; theme: MD3Theme}) {
  return (
    <Surface style={[styles.metricCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
      <Icon source={icon} size={19} color={theme.colors.primary} />
      <Text variant="labelMedium" numberOfLines={1} style={{color: theme.colors.onSurfaceVariant}}>{title}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.metricValue, {color: theme.colors.onSurface}]}>{value}</Text>
      {detail && <Text numberOfLines={2} style={[styles.metricDetail, {color: theme.colors.onSurfaceVariant}]}>{detail}</Text>}
    </Surface>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  loading: {padding: spacing.md},
  content: {paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120, gap: spacing.md},
  titleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  title: {fontWeight: '900'},
  periodRow: {flexDirection: 'row', gap: spacing.sm},
  periodPill: {flex: 1, textAlign: 'center', overflow: 'hidden', paddingHorizontal: spacing.sm, paddingVertical: 11, borderRadius: radii.pill, fontSize: 13, fontWeight: '700'},
  metricGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  metricCard: {flexGrow: 1, flexBasis: '45%', minWidth: 140, padding: spacing.md, gap: 7, borderRadius: radii.lg, borderWidth: 1},
  metricValue: {fontSize: 19, fontWeight: '900'},
  metricDetail: {fontSize: 10, lineHeight: 14},
  panel: {padding: spacing.md, borderRadius: radii.xl, borderWidth: 1},
  panelHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md},
  panelTitle: {fontWeight: '800'},
  chartEmpty: {height: 150, alignItems: 'center', justifyContent: 'center'},
  axisLabels: {flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs},
  axisLabel: {fontSize: 10, textAlign: 'center', flex: 1},
  chartLegend: {flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.sm},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 7},
  legendDot: {width: 8, height: 8, borderRadius: 4},
  legendLabel: {flex: 1, fontSize: 12},
  legendValue: {fontSize: 12, fontWeight: '800'},
  donutLayout: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: spacing.sm},
  statusLegend: {flex: 1, gap: spacing.sm},
  note: {fontSize: 11, marginTop: spacing.sm},
  productRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md},
  rank: {width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill},
  productInfo: {flex: 1, minWidth: 80, gap: 7},
  productMeta: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs},
  productName: {flex: 1, minWidth: 0, fontSize: 13, fontWeight: '700'},
  productQuantity: {fontSize: 11},
  barTrack: {height: 6, overflow: 'hidden', borderRadius: radii.pill},
  barFill: {height: '100%', borderRadius: radii.pill},
  productRevenue: {minWidth: 70, textAlign: 'right', fontSize: 11, fontWeight: '700'},
  emptyText: {paddingVertical: spacing.md, lineHeight: 20},
  footerMetrics: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  footerCard: {flex: 1, minWidth: 140, padding: spacing.md, borderRadius: radii.lg, borderWidth: 1, gap: spacing.xs},
  footerValue: {fontWeight: '800'},
});
