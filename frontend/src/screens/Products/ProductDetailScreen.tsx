import React, {useCallback, useState, useRef} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Alert,
  useWindowDimensions,
} from 'react-native';
import {Text, Button, Dialog, Portal, Icon, useTheme} from 'react-native-paper';
import {useFocusEffect, useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ProductsStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {StockStatusBadge} from '@components/StockStatusBadge';
import {SparklineChart} from '@components/SparklineChart';
import {PermissionGate} from '@components/PermissionGate';
import {productService} from '@api/services/productService';
import {Product} from '@app-types/models';
import {spacing, radii, shadows, useDynamicColors} from '@theme/theme';
import {formatMoney} from '@utils/currency';
import {haptics} from '@utils/haptics';

type Nav = NativeStackNavigationProp<ProductsStackParamList, 'ProductDetail'>;
type Rt = RouteProp<ProductsStackParamList, 'ProductDetail'>;

export function ProductDetailScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const colors = useDynamicColors();
  const {width: windowWidth} = useWindowDimensions();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'details'>('overview');
  const carouselScrollRef = useRef<ScrollView>(null);

  // Largeur responsive garantie sans débordement sur petit écran ou grand écran
  const cardWidth = Math.min(Math.max(windowWidth - 32, 260), 460);

  const scrollToImage = (index: number) => {
    if (!product?.images?.length) return;
    haptics.impactLight();
    const targetIdx = Math.max(0, Math.min(index, product.images.length - 1));
    setActiveImageIndex(targetIdx);
    carouselScrollRef.current?.scrollTo({x: targetIdx * cardWidth, animated: true});
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productService.get(params.productId);
      setProduct(data);
    } finally {
      setLoading(false);
    }
  }, [params.productId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await productService.remove(params.productId);
      setConfirmDelete(false);
      navigation.goBack();
    } catch {
      Alert.alert('Erreur', 'Impossible de supprimer ce produit.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading || !product) {
    return <LoadingScreen label="Chargement de l'article..." />;
  }

  const numPrice = parseFloat(product.price) || 0;
  const numPromo = product.promo_price ? parseFloat(product.promo_price) : null;
  const numPurchase = product.purchase_price ? parseFloat(product.purchase_price) : null;
  const currentPrice = product.on_promo && numPromo ? numPromo : numPrice;
  const totalStockValue = product.stock * currentPrice;
  
  // Stats & Marge dynamiques
  const unitMargin = numPurchase !== null ? currentPrice - numPurchase : null;
  const marginPercent =
    numPurchase && numPurchase > 0 && unitMargin !== null
      ? Math.round((unitMargin / currentPrice) * 100)
      : null;
  const totalProfitOnStock = unitMargin !== null ? unitMargin * product.stock : null;

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* Top Navbar */}
      <View style={[styles.topNav, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()}
          style={({pressed}) => [styles.navCircleBtn, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>

        <View style={styles.navTitleContainer}>
          <Text style={[styles.navBrand, {color: theme.colors.onSurface}]}>{product.marque || 'Article'}</Text>
          <Text style={[styles.navRef, {color: theme.colors.onSurfaceVariant}]}>Réf: {product.code}</Text>
        </View>

        <View style={styles.navActions}>
          <PermissionGate privilege="edit_product">
            <Pressable
          onPress={() => navigation.navigate('ProductForm', {productId: product.id})}
          style={({pressed}) => [styles.editPill, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}, pressed && {opacity: 0.7}]}>
          <Icon source="pencil-outline" size={16} color={theme.colors.onSurface}  />
        </Pressable>
          </PermissionGate>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Carrousel animé professionnel pour l'ensemble des images */}
        <View style={styles.mediaContainer}>
          {product.images && product.images.length > 0 ? (
            <View style={{position: 'relative', alignItems: 'center'}}>
              <View style={[styles.carouselWrapper, {width: cardWidth}]}>
                <ScrollView
                  ref={carouselScrollRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={e => {
                    const slide = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
                    setActiveImageIndex(slide);
                  }}
                  scrollEventThrottle={16}>
                  {product.images.map(img => (
                    <View key={img.id} style={[styles.imageCard, {width: cardWidth}]}>
                      <Image
                        source={{uri: img.image}}
                        style={styles.productImg}
                        resizeMode="cover"
                      />
                    </View>
                  ))}
                </ScrollView>

                {/* Badge compteur numérique (ex: 1 / 4) */}
                <View style={styles.carouselCounterBadge}>
                  <Icon source="image-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.carouselCounterText}>
                    {activeImageIndex + 1} / {product.images.length}
                  </Text>
                </View>

                {/* Bouton flèche gauche */}
                {product.images.length > 1 && activeImageIndex > 0 && (
                  <Pressable
                    onPress={() => scrollToImage(activeImageIndex - 1)}
                    style={[styles.carouselNavBtn, styles.carouselNavLeft]}>
                    <Icon source="chevron-left" size={24} color="#FFFFFF" />
                  </Pressable>
                )}

                {/* Bouton flèche droite */}
                {product.images.length > 1 && activeImageIndex < product.images.length - 1 && (
                  <Pressable
                    onPress={() => scrollToImage(activeImageIndex + 1)}
                    style={[styles.carouselNavBtn, styles.carouselNavRight]}>
                    <Icon source="chevron-right" size={24} color="#FFFFFF" />
                  </Pressable>
                )}
              </View>

              {/* Indicateurs de pagination animés */}
              {product.images.length > 1 && (
                <View style={styles.paginationDots}>
                  {product.images.map((_, idx) => (
                    <Pressable
                      key={idx}
                      onPress={() => scrollToImage(idx)}
                      hitSlop={6}
                      style={[
                        styles.dot,
                        idx === activeImageIndex && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              )}

              {/* Barre de vignettes miniatures cliquables */}
              {product.images.length > 1 && (
                <View style={styles.thumbnailRow}>
                  {product.images.map((img, idx) => (
                    <Pressable
                      key={img.id}
                      onPress={() => scrollToImage(idx)}
                      style={[
                        styles.thumbnailItem,
                        idx === activeImageIndex && styles.thumbnailItemActive,
                      ]}>
                      <Image source={{uri: img.image}} style={styles.thumbnailImg} resizeMode="cover" />
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={[styles.placeholderCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
              <Icon source="package-variant-closed" size={48} color={theme.colors.onSurfaceVariant} />
              <Text style={[styles.placeholderText, {color: theme.colors.onSurfaceVariant}]}>Aucun visuel associé</Text>
            </View>
          )}
        </View>

        {/* Hero Info Header */}
        <View style={[styles.heroSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.categoryRow}>
            {product.category?.name ? (
              <View style={[styles.categoryBadge, {backgroundColor: theme.colors.primaryContainer, borderColor: theme.colors.outline}]}>
                <Text style={[styles.categoryText, {color: theme.colors.onPrimaryContainer}]}>{product.category.name.toUpperCase()}</Text>
              </View>
            ) : null}
            <StockStatusBadge stock={product.stock} minThreshold={5} />
          </View>

          <Text variant="headlineSmall" style={[styles.productName, {color: theme.colors.onSurface}]}>
            {product.name}
          </Text>

          {/* Price & Sparkline Banner */}
          <View style={[styles.priceBanner, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}]}>
            <View>
              <Text style={[styles.priceLabel, {color: theme.colors.onSurfaceVariant}]}>PRIX UNITAIRE</Text>
              <View style={styles.priceRow}>
                <Text style={[styles.mainPrice, {color: theme.colors.onSurface}]}>{formatMoney(currentPrice)}</Text>
                {product.on_promo && numPromo && (
                  <Text style={[styles.oldPrice, {color: theme.colors.onSurfaceVariant}]}>{formatMoney(numPrice)}</Text>
                )}
              </View>
            </View>
            <View style={styles.sparklineWrap}>
              <SparklineChart
                color={product.stock > 5 ? '#6fc6e0' : '#FF4757'}
              />
            </View>
          </View>
        </View>

        {/* Tab Filters */}
        <View style={styles.tabPillsRow}>
          <Pressable
            onPress={() => setSelectedTab('overview')}
            style={[
              styles.tabPill,
              {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline},
              selectedTab === 'overview' && {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder},
            ]}>
            <Text style={[
              styles.tabPillText,
              {color: theme.colors.onSurfaceVariant},
              selectedTab === 'overview' && {color: colors.primary},
            ]}>
              Aperçu & KPI
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedTab('details')}
            style={[
              styles.tabPill,
              {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline},
              selectedTab === 'details' && {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder},
            ]}>
            <Text style={[
              styles.tabPillText,
              {color: theme.colors.onSurfaceVariant},
              selectedTab === 'details' && {color: colors.primary},
            ]}>
              Fiche Technique
            </Text>
          </Pressable>
        </View>

        {selectedTab === 'overview' ? (
          <View>
            {/* KPI Metric Grid — responsive 2 colonnes avec stats dynamiques */}
            <View style={styles.kpiGrid}>
              {/* Prix d'achat */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="cart-arrow-down" size={18} color="#00D2FF" />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>PRIX D'ACHAT HT</Text>
                </View>
                <Text style={[styles.kpiValue, {color: theme.colors.onSurface}]}>
                  {numPurchase !== null ? formatMoney(numPurchase) : 'Non renseigné'}
                </Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>Coût d'acquisition</Text>
              </View>

              {/* Marge commerciale */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="trending-up" size={18} color="#6fc6e0" />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>MARGE COMMERCIALE</Text>
                </View>
                <Text style={[styles.kpiValue, {color: '#6fc6e0'}]}>
                  {marginPercent !== null ? `+${marginPercent}%` : 'N/A'}
                </Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>
                  {unitMargin !== null ? `Gain : ${formatMoney(unitMargin)} / pc` : 'Prix d’achat requis'}
                </Text>
              </View>

              {/* Stock en main */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="cube-outline" size={18} color={colors.primary} />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>STOCK EN MAIN</Text>
                </View>
                <Text style={[styles.kpiValue, {color: theme.colors.onSurface}]}>{product.stock} pcs</Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>
                  {product.stock > 5 ? 'Niveau optimal' : product.stock > 0 ? 'Alerte réassort' : 'Rupture'}
                </Text>
              </View>

              {/* Valeur totale du stock */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="wallet-outline" size={18} color={colors.secondary} />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>VALEUR DU STOCK</Text>
                </View>
                <Text style={[styles.kpiValue, {color: theme.colors.onSurface}]}>{formatMoney(totalStockValue)}</Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>Valorisation prix vente</Text>
              </View>

              {/* Profit théorique sur stock */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="cash-plus" size={18} color="#A78BFA" />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>PROFIT ESTIMÉ</Text>
                </View>
                <Text style={[styles.kpiValue, {color: totalProfitOnStock !== null && totalProfitOnStock >= 0 ? '#A78BFA' : colors.danger}]}>
                  {totalProfitOnStock !== null ? formatMoney(totalProfitOnStock) : 'N/A'}
                </Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>Bénéfice brut potentiel</Text>
              </View>

              {/* État commercial */}
              <View style={[styles.kpiCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.kpiIconRow}>
                  <Icon source="shield-check-outline" size={18} color={colors.warning} />
                  <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>ÉTAT COMMERCIAL</Text>
                </View>
                <Text style={[styles.kpiValue, {color: product.available ? colors.primary : colors.danger}]}>
                  {product.available ? 'Actif' : 'Inactif'}
                </Text>
                <Text style={[styles.kpiSub, {color: theme.colors.onSurfaceVariant}]}>Visibilité catalogue</Text>
              </View>
            </View>

            {/* Promo badge si en promotion */}
            {product.on_promo && numPromo && (
              <View style={[styles.promoBanner, {backgroundColor: colors.warningBg, borderColor: colors.warning + '40'}]}>
                <Icon source="sale" size={18} color={colors.warning} />
                <View style={{flex: 1}}>
                  <Text style={[styles.promoBannerTitle, {color: colors.warning}]}>Article en promotion</Text>
                  <Text style={[styles.promoBannerSub, {color: theme.colors.onSurfaceVariant}]}>
                    Prix remisé : {formatMoney(numPromo)} · Économie : {formatMoney(numPrice - numPromo)}
                  </Text>
                </View>
              </View>
            )}

            {/* Quick Stock Movement CTA Banner */}
            <View style={[styles.stockActionBanner, {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder}]}>
              <View style={styles.stockActionLeft}>
                <Icon source="swap-vertical" size={24} color={colors.primary} />
                <View>
                  <Text style={[styles.stockActionTitle, {color: theme.colors.onSurface}]}>Mouvement de Stock</Text>
                  <Text style={[styles.stockActionSub, {color: theme.colors.onSurfaceVariant}]}>Enregistrer une réception ou sortie</Text>
                </View>
              </View>
              <Pressable
                onPress={() => navigation.navigate('StockMovements' as any)}
                style={({pressed}) => [styles.actionGoBtn, {backgroundColor: colors.primary}, pressed && {opacity: 0.8}]}>
                <Text style={[styles.actionGoBtnText, {color: colors.onPrimary}]}>Gérer</Text>
                <Icon source="chevron-right" size={16} color={colors.onPrimary} />
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={[styles.detailsCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, {color: theme.colors.onSurfaceVariant}]}>Référence / SKU</Text>
              <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{product.code}</Text>
            </View>
            <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, {color: theme.colors.onSurfaceVariant}]}>Marque / Fabricant</Text>
              <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{product.marque || 'Non spécifiée'}</Text>
            </View>
            <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, {color: theme.colors.onSurfaceVariant}]}>Catégorie</Text>
              <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{product.category?.name || 'Générale'}</Text>
            </View>
            <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, {color: theme.colors.onSurfaceVariant}]}>Date d'enregistrement</Text>
              <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>
                {product.created_at ? new Date(product.created_at).toLocaleDateString('fr-FR') : 'N/A'}
              </Text>
            </View>

            {product.on_promo && numPromo && (
              <>
                <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, {color: theme.colors.onSurfaceVariant}]}>Prix remisé</Text>
                  <Text style={[styles.detailVal, {color: colors.warning, fontWeight: '800'}]}>{formatMoney(numPromo)}</Text>
                </View>
              </>
            )}

            {product.variant_options && product.variant_options.length > 0 ? (
              <>
                <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
                <Text style={[styles.descTitle, {color: theme.colors.onSurface}]}>Variantes disponibles</Text>
                <View style={{gap: 8, marginTop: 6}}>
                  {product.variant_options.map(group => (
                    <View key={group.name}>
                      <Text style={{fontSize: 12, fontWeight: '700', color: theme.colors.onSurfaceVariant, marginBottom: 4}}>
                        {group.name}
                      </Text>
                      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
                        {group.values.map(v => (
                          <View
                            key={v.label}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 999,
                              borderWidth: 1,
                              borderColor: theme.colors.outline,
                              backgroundColor: theme.colors.surfaceVariant,
                            }}>
                            {v.hex ? (
                              <View style={{width: 12, height: 12, borderRadius: 6, backgroundColor: v.hex}} />
                            ) : null}
                            <Text style={{fontSize: 12, fontWeight: '600', color: theme.colors.onSurface}}>{v.label}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {product.description ? (
              <>
                <View style={[styles.detailDivider, {backgroundColor: theme.colors.outline}]} />
                <Text style={[styles.descTitle, {color: theme.colors.onSurface}]}>Description</Text>
                <Text style={[styles.descBody, {color: theme.colors.onSurfaceVariant}]}>{product.description}</Text>
              </>
            ) : null}
          </View>
        )}

        {/* Delete Action Gate */}
        <PermissionGate privilege="delete_product">
          <Pressable
            onPress={() => setConfirmDelete(true)}
            style={({pressed}) => [styles.deleteBtn, pressed && {opacity: 0.7}]}>
            <Icon source="trash-can-outline" size={18} color="#FF4757" />
            <Text style={styles.deleteBtnText}>Supprimer cet article</Text>
          </Pressable>
        </PermissionGate>
      </ScrollView>

      {/* Confirmation Dialog */}
      <Portal>
        <Dialog
          visible={confirmDelete}
          onDismiss={() => setConfirmDelete(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <Dialog.Title style={styles.dialogTitle}>Supprimer le produit ?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              Cette suppression retirera définitivement « {product.name} » de votre catalogue et de vos inventaires.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor={theme.colors.onSurfaceVariant} onPress={() => setConfirmDelete(false)}>
              Annuler
            </Button>
            <Button textColor="#FF4757" onPress={handleDelete} loading={deleting}>
              Supprimer
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: 20,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  navTitleContainer: {
    alignItems: 'center',
  },
  navBrand: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  navRef: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    fontWeight: '500',
  },
  navActions: {
    minWidth: 40,
    alignItems: 'flex-end',
  },
  editPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  editPillText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 12,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },
  mediaContainer: {
    marginBottom: spacing.md,
    width: '100%',
    alignItems: 'center',
    overflow: 'hidden',
  },
  imageCard: {
    height: 250,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: '#111722',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    maxWidth: '100%',
  },
  carouselWrapper: {
    position: 'relative',
    borderRadius: radii.xl,
    overflow: 'hidden',
    alignSelf: 'center',
    maxWidth: '100%',
  },
  carouselCounterBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(7, 10, 15, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  carouselCounterText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  carouselNavBtn: {
    position: 'absolute',
    top: '42%',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(7, 10, 15, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  carouselNavLeft: {
    left: 10,
  },
  carouselNavRight: {
    right: 10,
  },
  thumbnailRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    justifyContent: 'center',
  },
  thumbnailItem: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  thumbnailItemActive: {
    borderColor: '#6fc6e0',
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  placeholderCard: {
    height: 180,
    borderRadius: radii.xl,
    backgroundColor: '#111722',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 13,
  },
  paginationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#6fc6e0',
  },
  heroSection: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: spacing.md,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  categoryBadge: {
    backgroundColor: 'rgba(0, 210, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.25)',
  },
  categoryText: {
    color: '#00D2FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  productName: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: spacing.md,
  },
  priceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  priceLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  mainPrice: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  oldPrice: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 14,
    textDecorationLine: 'line-through',
  },
  sparklineWrap: {
    width: 90,
    alignItems: 'flex-end',
  },
  tabPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  tabPillActive: {
    backgroundColor: '#6fc6e01f',
    borderColor: 'rgba(0, 229, 153, 0.3)',
  },
  tabPillText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '700',
    fontSize: 13,
  },
  tabPillTextActive: {
    color: '#6fc6e0',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.md,
  },
  kpiCard: {
    // Responsive : prend 50% moins le gap sur tous les écrans
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  kpiIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  kpiLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  kpiValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  kpiSub: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 11,
    marginTop: 2,
  },
  stockActionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  stockActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  stockActionTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  stockActionSub: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 11,
    marginTop: 1,
  },
  actionGoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  actionGoBtnText: {
    fontWeight: '800',
    fontSize: 12,
  },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  promoBannerTitle: {
    fontWeight: '800',
    fontSize: 13,
  },
  promoBannerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailKey: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 13,
  },
  detailVal: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  detailDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginVertical: 4,
  },
  descTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    marginTop: spacing.sm,
    marginBottom: 4,
  },
  descBody: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 13,
    lineHeight: 20,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.25)',
    backgroundColor: 'rgba(255, 71, 87, 0.06)',
    marginTop: spacing.sm,
  },
  deleteBtnText: {
    color: '#FF4757',
    fontWeight: '700',
    fontSize: 13,
  },
  dialog: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  dialogTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dialogText: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
});
