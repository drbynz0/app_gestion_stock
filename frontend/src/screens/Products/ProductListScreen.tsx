import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, Image, Pressable, RefreshControl} from 'react-native';
import {Text, FAB, Surface, Icon, useTheme} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {ProductsStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {StockStatusBadge} from '@components/StockStatusBadge';
import {SparklineChart} from '@components/SparklineChart';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {PermissionGate} from '@components/PermissionGate';
import {AppFAB} from '@components/AppFAB';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {productService} from '@api/services/productService';
import {Product} from '@app-types/models';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';
import {spacing, radii, shadows} from '@theme/theme';
import {formatMoney} from '@utils/currency';
import {haptics} from '@utils/haptics';
import {useWatched} from '@hooks/useWatched';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {notifySuccess} from '@utils/notifications';
import {FilterMenuButton} from '@components/FilterMenuButton';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<ProductsStackParamList, 'ProductList'>,
  DrawerNavigationProp<DrawerParamList>
>;

type StockFilter = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export function ProductListScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await productService.list();
      setProducts(data);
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

  const inStockCount = products.filter(p => p.stock > (p.min_stock_threshold ?? 5)).length;
  const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= (p.min_stock_threshold ?? 5)).length;
  const outOfStockCount = products.filter(p => p.stock <= 0).length;
  const categories = Array.from(
    new Map(products.filter(p => p.category).map(p => [p.category.id, p.category])).values(),
  ).sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  const filtered = products.filter(p => {
    const matchesQuery =
      !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.code.toLowerCase().includes(query.toLowerCase()) ||
      p.marque.toLowerCase().includes(query.toLowerCase()) ||
      p.category?.name?.toLowerCase().includes(query.toLowerCase());

    if (!matchesQuery) return false;
    if (selectedCategoryId !== null && p.category?.id !== selectedCategoryId) return false;

    if (stockFilter === 'IN_STOCK') return p.stock > (p.min_stock_threshold ?? 5);
    if (stockFilter === 'LOW_STOCK') return p.stock > 0 && p.stock <= (p.min_stock_threshold ?? 5);
    if (stockFilter === 'OUT_OF_STOCK') return p.stock <= 0;
    return true;
  });

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'Products') return;
    if (tab === 'Dashboard') navigation.navigate('Dashboard' as any);
    if (tab === 'StockMovements') navigation.navigate('StockMovements' as any);
    if (tab === 'Inventories') navigation.navigate('Inventories' as any);
    if (tab === 'More') navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer();
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.background, paddingBottom: 60}}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
        badgeCount={outOfStockCount}
      />

      <View style={[styles.headerTitleWrap, {backgroundColor: theme.colors.background}]}>
        <Text variant="headlineSmall" style={styles.pageTitle}>
          Catalogue & Stocks
        </Text>
        <Text variant="bodySmall" style={styles.pageSubtitle}>
          {products.length} articles répertoriés
        </Text>
      </View>

      <View style={styles.searchRow}>
        <Pressable
          onPress={() => setScannerOpen(true)}
          style={({pressed}) => [
            styles.scanBtn,
            {backgroundColor: '#6fc6e01f', borderColor: 'rgba(0, 229, 153, 0.3)'},
            pressed && {opacity: 0.75},
          ]}>
          <Icon source="barcode-scan" size={22} color="#6fc6e0" />
        </Pressable>
      </View>

      {/* Filtres catégorie (gauche) et état du stock (droite) */}
      <View style={styles.filterBar}>
        <FilterMenuButton<number | 'all'>
          icon="shape-outline"
          accessibilityLabel="Filtrer par catégorie"
          value={selectedCategoryId ?? 'all'}
          options={[
            {label: 'Toutes les catégories', value: 'all'},
            ...categories.map(category => ({label: category.name, value: category.id})),
          ]}
          onSelect={value => setSelectedCategoryId(value === 'all' ? null : value)}
          extraItem={{label: 'Gérer les catégories', icon: 'cog-outline', onPress: () => navigation.navigate('CategoryList')}}
        />
        <FilterMenuButton<StockFilter>
          icon="package-variant"
          accessibilityLabel="Filtrer par état du stock"
          value={stockFilter}
          options={[
            {label: `Tous (${products.length})`, value: 'ALL'},
            {label: `En stock (${inStockCount})`, value: 'IN_STOCK'},
            {label: `Alerte (${lowStockCount})`, value: 'LOW_STOCK'},
            {label: `Rupture (${outOfStockCount})`, value: 'OUT_OF_STOCK'},
          ]}
          onSelect={setStockFilter}
        />
      </View>

      {loading && products.length === 0 ? (
        <SkeletonList count={5} />
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="cube-outline"
          title="Aucun produit trouvé"
          description={
            query || stockFilter !== 'ALL' || selectedCategoryId !== null
              ? 'Modifiez votre recherche ou vos filtres.'
              : 'Commencez par ajouter votre premier produit.'
          }
        />
      ) : (
        <FlatList
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => {
                haptics.impactLight();
                load();
              }}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({item, index}) => {
            const isCritical = item.stock > 0 && item.stock <= (item.min_stock_threshold ?? 5);
            const isOutOfStock = item.stock <= 0;
            const priceStr = formatMoney(item.on_promo && item.promo_price ? item.promo_price : item.price);
            const mainImg = item.images?.[0]?.image;

            return (
              <SwipeableRow
                isFirst={index === 0}
                isLast={index === filtered.length - 1}
                onEdit={() => navigation.navigate('ProductForm', {productId: item.id})}
                onDelete={async () => {
                  try {
                    await productService.remove(item.id);
                    notifySuccess('Produit supprimé avec succès !');
                    load();
                  } catch {}
                }}
                deleteTitle="Supprimer le produit"
                deleteMessage={`Êtes-vous sûr de vouloir supprimer définitivement "${item.name}" ?`}>
                <GmailListItem
                  avatar={{
                    imageUri: mainImg,
                    text: item.name,
                    backgroundColor: isOutOfStock
                      ? 'rgba(255, 71, 87, 0.16)'
                      : isCritical
                      ? 'rgba(255, 165, 2, 0.16)'
                      : 'rgba(0, 229, 153, 0.16)',
                    color: isOutOfStock ? '#FF4757' : isCritical ? '#FFA502' : '#6fc6e0',
                  }}
                  title={item.name}
                  timeOrMeta={priceStr}
                  hasDot={isOutOfStock || isCritical}
                  dotColor={isOutOfStock ? '#FF4757' : '#FFA502'}
                  subtitle={`${item.marque || 'Général'} · Réf: ${item.code}`}
                  snippet={
                    item.reserved_stock && item.reserved_stock > 0
                      ? `Dispo: ${item.available_stock ?? Math.max(0, item.stock - item.reserved_stock)} · Rés: ${item.reserved_stock}`
                      : item.category?.name || item.description || 'Catalogue'
                  }
                  badge={{
                    label: isOutOfStock
                      ? 'Rupture'
                      : isCritical
                      ? `Stock critique (${item.stock})`
                      : `En stock (${item.stock})`,
                    color: isOutOfStock ? '#FF4757' : isCritical ? '#FFA502' : '#6fc6e0',
                    backgroundColor: isOutOfStock
                      ? 'rgba(255, 71, 87, 0.14)'
                      : isCritical
                      ? 'rgba(255, 165, 2, 0.14)'
                      : 'rgba(0, 229, 153, 0.14)',
                  }}
                  badge2={
                    item.on_promo
                      ? {
                          label: 'PROMO',
                          color: '#FF4757',
                          backgroundColor: 'rgba(255, 71, 87, 0.14)',
                        }
                      : undefined
                  }
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('product', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('product', item.id, item.name, item.marque || ''),
                    accessibilityLabel: `Favori ${item.name}`,
                  }}
                  onPress={() => navigation.navigate('ProductDetail', {productId: item.id})}
                />
              </SwipeableRow>
            );
          }}
        />
      )}

      <AppFAB
        privilege="add_product"
        onPress={() => navigation.navigate('ProductForm', {})}
      />

      {/* Modal Scanner de Code-Barres */}
      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={code => setQuery(code)}
        title="Recherche par Code-Barres"
        subtitle="Scannez un code pour filtrer instantanément"
      />

      {/* Floating Island Bottom Navigation Dock */}
      <FloatingBottomNav activeTab="Products" onTabPress={handleTabPress} visible={chromeVisible} />
    </View>
  );
}

function ProductRow({product, onPress}: {product: Product; onPress: () => void}) {
  const theme = useTheme();
  const mainImage = product.images?.[0];

  const isCritical = product.stock <= 5;
  const isOutOfStock = product.stock <= 0;
  const color = isOutOfStock ? '#FF4757' : isCritical ? '#FFA502' : '#6fc6e0';
  const sparkData = isOutOfStock
    ? [50, 40, 20, 10, 5, 0]
    : isCritical
    ? [55, 45, 40, 30, 20, 12]
    : [20, 35, 40, 55, 70, 85];

  return (
    <Surface
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outline,
        },
      ]}
      elevation={0}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({pressed}) => [styles.rowTouchable, pressed && {opacity: 0.85}]}>
        {mainImage ? (
          <Image source={{uri: mainImage.image}} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, {backgroundColor: theme.colors.surfaceVariant}]}>
            <Text style={styles.avatarText}>
              {product.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.rowInfo}>
          <Text variant="titleMedium" numberOfLines={1} style={styles.productName}>
            {product.name}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {product.marque || 'Général'} · Réf: {product.code}
          </Text>

          <View style={styles.rowFooter}>
            <Text variant="titleMedium" style={styles.price}>
              {formatMoney(product.on_promo && product.promo_price ? product.promo_price : product.price)}
            </Text>
            <StockStatusBadge stock={product.stock} minThreshold={5} />
          </View>
        </View>

        <View style={styles.sparkCol}>
          <SparklineChart
            data={sparkData}
            color={color}
            width={65}
            height={28}
            strokeWidth={1.8}
            showGradient={false}
          />
        </View>
      </Pressable>
    </Surface>
  );
}

const styles = StyleSheet.create({
  headerTitleWrap: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    opacity: 0.5,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  scanBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: 0,
  },
  row: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.card,
    marginBottom: spacing.xs,
  },
  rowTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    marginRight: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatarText: {
    fontWeight: '900',
    color: '#FFFFFF',
    fontSize: 16,
  },
  rowInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productName: {
    fontWeight: '800',
  },
  muted: {
    opacity: 0.5,
    marginTop: 2,
    marginBottom: 4,
    fontSize: 11,
  },
  rowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  price: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  sparkCol: {
    marginLeft: spacing.xs,
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
});
