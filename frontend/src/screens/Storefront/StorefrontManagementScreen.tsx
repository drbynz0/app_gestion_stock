import React, {useCallback, useRef, useState} from 'react';
import {Image, Linking, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Icon, Switch, Text, TextInput, useTheme} from 'react-native-paper';
import type {MD3Theme} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {useAuthStore} from '@store/authStore';
import {storefrontService, StorefrontAnalytics, StorefrontConfig, StorefrontProduct} from '@api/services/storefrontService';
import {extractErrorMessage} from '@api/client';
import {spacing, radii} from '@theme/theme';
import {notifyError, notifySuccess} from '@utils/notifications';

const PERIODS: Array<7 | 30 | 90> = [7, 30, 90];

export function StorefrontManagementScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList, 'Storefront'>>();
  const theme = useTheme();
  const user = useAuthStore(state => state.user);
  const isPrimaryAdmin = !!user?.is_primary_admin;
  const [config, setConfig] = useState<StorefrontConfig | null>(null);
  const [analytics, setAnalytics] = useState<StorefrontAnalytics | null>(null);
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [productQuery, setProductQuery] = useState('');
  const productQueryRef = useRef('');
  const [productPage, setProductPage] = useState<number | null>(1);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productSavingId, setProductSavingId] = useState<number | null>(null);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async (page: number, query: string, append = false) => {
    setProductsLoading(true);
    try {
      const result = await storefrontService.getProducts({page, page_size: 50, q: query});
      setProducts(current => append ? [...current, ...result.results] : result.results);
      setProductCount(result.count);
      setProductPage(result.next ? page + 1 : null);
      setError('');
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Impossible de charger le catalogue de la boutique.'));
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [store, stats] = await Promise.all([
        storefrontService.getConfig(),
        storefrontService.getAnalytics(days),
      ]);
      setConfig(store);
      setDescription(store.description || '');
      setAnalytics(stats);
      await loadProducts(1, productQueryRef.current.trim());
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Impossible de charger votre boutique.'));
    } finally {
      setLoading(false);
    }
  }, [days, loadProducts]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const updateStore = async (payload: {enabled?: boolean; description?: string}, successMessage: string) => {
    setSaving(true);
    setError('');
    try {
      const updated = await storefrontService.updateConfig(payload);
      setConfig(updated);
      setDescription(updated.description || '');
      notifySuccess(successMessage);
    } catch (requestError) {
      notifyError('Enregistrement impossible', extractErrorMessage(requestError, 'La modification n’a pas été enregistrée.'));
    } finally {
      setSaving(false);
    }
  };

  const updateProductVisibility = async (product: StorefrontProduct, visible: boolean) => {
    setProductSavingId(product.id);
    setError('');
    try {
      const updated = await storefrontService.setProductVisibility(product.id, visible);
      setProducts(current => current.map(item => item.id === updated.id ? updated : item));
      notifySuccess(visible ? 'Produit publié sur le site client.' : 'Produit retiré du site client.');
    } catch (requestError) {
      notifyError('Modification impossible', extractErrorMessage(requestError, 'La visibilité du produit n’a pas pu être mise à jour.'));
    } finally {
      setProductSavingId(null);
    }
  };

  const openStore = async () => {
    if (!config?.public_url) {
      notifyError('Lien public indisponible', 'Configurez STOREFRONT_PUBLIC_URL sur le serveur pour obtenir le lien public de la boutique.');
      return;
    }
    try {
      await Linking.openURL(config.public_url);
    } catch {
      notifyError('Ouverture impossible', 'Impossible d’ouvrir le site client sur cet appareil.');
    }
  };

  const maxDaily = Math.max(1, ...(analytics?.daily.map(item => item.visits + item.product_views) || [1]));

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader showBack showBackActions={false} onBack={() => navigation.goBack()} title="Ma boutique" />
      {!isPrimaryAdmin ? (
        <View style={styles.accessDenied}>
          <Icon source="store-lock-outline" size={38} color={theme.colors.onSurfaceVariant} />
          <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800', marginTop: spacing.md}}>Accès réservé à l’admin principale</Text>
          <Text style={{color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: spacing.xs}}>La publication et les statistiques de la boutique sont réservées à l’administratrice principale de l’entreprise.</Text>
        </View>
      ) : loading ? (
        <View style={{padding: spacing.md}}><SkeletonList count={5} /></View>
      ) : error && !config ? (
        <ErrorState onRetry={() => void load()} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}>
          <View style={styles.heading}>
            <View style={{flex: 1}}>
              <Text variant="headlineSmall" style={{color: theme.colors.onSurface, fontWeight: '900'}}>Ma boutique en ligne</Text>
              <Text style={{color: theme.colors.onSurfaceVariant, marginTop: 3}}>Gérez sa visibilité et suivez son activité.</Text>
            </View>
          </View>

          {error ? <Text style={[styles.feedback, {color: theme.colors.error}]}>{error}</Text> : null}

          <View style={[styles.publishCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.publishTop}>
              <View style={{flex: 1}}>
                <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Visibilité de la boutique</Text>
              </View>
              <Switch
                value={!!config?.enabled}
                disabled={saving}
                onValueChange={enabled => void updateStore({enabled}, enabled ? 'Votre boutique est maintenant publiée.' : 'Votre boutique a été masquée.')}
                accessibilityLabel="Publier ou masquer ma boutique"
              />
            </View>
          </View>

          <View style={[styles.productCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.sectionTitle}>
              <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Produits du site client</Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, marginTop: 4}}>Choisissez précisément les produits visibles dans votre boutique en ligne.</Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 10, marginTop: 5}}>{products.length} sur {productCount} produits chargés · {products.filter(product => product.storefront_visible).length} publiés sur cette page</Text>
            </View>
            <View style={styles.productSearchRow}>
              <TextInput
                mode="outlined"
                dense
                label="Rechercher un produit"
                value={productQuery}
                onChangeText={value => { productQueryRef.current = value; setProductQuery(value); }}
                onSubmitEditing={() => void loadProducts(1, productQueryRef.current.trim())}
                returnKeyType="search"
                style={styles.productSearchInput}
                accessibilityLabel="Rechercher dans les produits de la boutique"
              />
              <Button mode="contained-tonal" onPress={() => void loadProducts(1, productQueryRef.current.trim())} compact>
                Rechercher
              </Button>
            </View>
            {productsLoading && products.length === 0 ? <SkeletonList count={4} /> : products.length ? (
              <View style={styles.productList}>
                {products.map(product => (
                  <View key={product.id} style={[styles.storeProductRow, {borderTopColor: theme.colors.outline}]}>
                    <View style={[styles.productThumb, {backgroundColor: theme.colors.surfaceVariant}]}>
                        {product.image ? <Image source={{uri: product.image}} style={styles.productThumbImage} resizeMode="cover" /> : <Icon source="package-variant-closed" size={19} color={theme.colors.primary} />}
                    </View>
                    <View style={styles.storeProductInfo}>
                      <Text numberOfLines={1} style={{color: theme.colors.onSurface, fontWeight: '700'}}>{product.name}</Text>
                      <Text numberOfLines={1} style={{color: theme.colors.onSurfaceVariant, fontSize: 10, marginTop: 2}}>
                        {product.category || product.code} · {product.available ? `${product.stock} en stock` : 'Désactivé dans le catalogue'}
                      </Text>
                      <Text style={{color: product.storefront_visible ? '#28C897' : theme.colors.onSurfaceVariant, fontSize: 9, fontWeight: '800', marginTop: 3}}>
                        {product.storefront_visible ? 'PUBLIÉ SUR LE SITE' : 'MASQUÉ DU SITE'}
                      </Text>
                    </View>
                    <Switch
                      value={product.storefront_visible}
                      disabled={productSavingId === product.id}
                      onValueChange={visible => void updateProductVisibility(product, visible)}
                      accessibilityLabel={`${product.storefront_visible ? 'Retirer' : 'Publier'} ${product.name} sur le site client`}
                    />
                  </View>
                ))}
              </View>
            ) : !productsLoading ? (
              <Text style={{color: theme.colors.onSurfaceVariant, paddingVertical: spacing.md}}>
                {productQuery ? 'Aucun produit ne correspond à cette recherche.' : 'Aucun produit dans votre catalogue.'}
              </Text>
            ) : null}
            {productsLoading && products.length > 0 ? <View style={{paddingVertical: spacing.sm}}><SkeletonList count={1} /></View> : null}
            {productPage ? (
              <Button mode="text" disabled={productsLoading} loading={productsLoading} onPress={() => void loadProducts(productPage, productQueryRef.current.trim(), true)} style={{marginTop: spacing.xs}}>
                Charger plus de produits
              </Button>
            ) : null}
          </View>

          <View style={[styles.detailsCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.sectionTitle}>
              <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Présentation publique</Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, marginTop: 4}}>Présentez votre entreprise aux clients.</Text>
            </View>
            <View style={[styles.companyIdentity, {backgroundColor: theme.colors.surfaceVariant}]}>
              <Icon source="domain" size={20} color={theme.colors.primary} />
              <View style={{flex: 1}}>
                <Text style={{color: theme.colors.onSurface, fontWeight: '700'}}>{config?.company_name}</Text>
                <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: 2}}>/{config?.slug}</Text>
              </View>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>{config?.currency}</Text>
            </View>
            <TextInput
              mode="outlined"
              label="Description de la boutique"
              value={description}
              onChangeText={setDescription}
              multiline
              maxLength={500}
              placeholder="Décrivez vos produits et votre entreprise aux clients…"
              style={styles.descriptionInput}
            />
            <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 10, textAlign: 'right', marginTop: -4}}>{description.length}/500</Text>
            <Button
              mode="contained-tonal"
              disabled={saving || description === (config?.description || '')}
              loading={saving}
              onPress={() => void updateStore({description: description.trim()}, 'La présentation a été mise à jour.')}
              style={styles.saveButton}>
              Enregistrer la présentation
            </Button>
            {config?.public_url ? (
              <Pressable onPress={() => void openStore()} style={[styles.urlRow, {borderColor: theme.colors.outline}]}>
                <Icon source="link-variant" size={18} color={theme.colors.primary} />
                <Text numberOfLines={1} style={{color: theme.colors.primary, flex: 1, fontWeight: '700'}}>{config.public_url}</Text>
                <Icon source="open-in-new" size={18} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            ) : (
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: spacing.md}}>
                Le lien public sera affiché après configuration de l’adresse du site client sur le serveur.
              </Text>
            )}
          </View>

          <View style={styles.analyticsHeading}>
            <View>
              <Text variant="titleLarge" style={{color: theme.colors.onSurface, fontWeight: '900'}}>Statistiques</Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, marginTop: 3}}>Activité des visiteurs et des commandes.</Text>
            </View>
            <View style={[styles.periodSelector, {backgroundColor: theme.colors.surfaceVariant}]}>
              {PERIODS.map(period => (
                <Pressable
                  key={period}
                  onPress={() => setDays(period)}
                  style={[styles.periodButton, days === period && {backgroundColor: theme.colors.surface}]}
                  accessibilityState={{selected: days === period}}>
                  <Text style={{color: days === period ? theme.colors.primary : theme.colors.onSurfaceVariant, fontSize: 10, fontWeight: '800'}}>{period} j</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.metricsGrid}>
            <MetricCard label="Visiteurs uniques" value={analytics?.visitors ?? 0} icon="account-multiple-outline" theme={theme} />
            <MetricCard label="Pages boutique vues" value={analytics?.visits ?? 0} icon="eye-outline" theme={theme} />
            <MetricCard label="Vues produits" value={analytics?.product_views ?? 0} icon="package-variant-closed" theme={theme} />
            <MetricCard label="Commandes envoyées" value={analytics?.orders ?? 0} icon="cart-check" theme={theme} />
          </View>
          <Text style={[styles.metricsFootnote, {color: theme.colors.onSurfaceVariant}]}>Un visiteur unique correspond à une session de navigateur. Les statistiques sont agrégées.</Text>

          <View style={[styles.analyticsCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Produits les plus consultés</Text>
            {analytics?.top_products.length ? analytics.top_products.map((product, index) => (
              <View key={product.product_id} style={[styles.topProduct, index > 0 && {borderTopColor: theme.colors.outline, borderTopWidth: StyleSheet.hairlineWidth}]}>
                <View style={[styles.rank, {backgroundColor: theme.colors.surfaceVariant}]}><Text style={{color: theme.colors.primary, fontWeight: '800'}}>{index + 1}</Text></View>
                <Text numberOfLines={1} style={{color: theme.colors.onSurface, flex: 1, fontWeight: '700'}}>{product.product__name}</Text>
                <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>{product.views} vue{product.views > 1 ? 's' : ''}</Text>
              </View>
            )) : <Text style={{color: theme.colors.onSurfaceVariant, marginTop: spacing.md}}>Les consultations de produits apparaîtront ici.</Text>}
          </View>

          <View style={[styles.analyticsCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Activité récente</Text>
            {analytics?.daily.length ? (
              <View style={styles.chart}>
                {analytics.daily.slice(-14).map(day => {
                  const total = day.visits + day.product_views;
                  return <View key={day.created_at__date} style={styles.chartColumn}>
                    <View style={styles.barTrack}><View style={[styles.barFill, {height: `${Math.max(4, total / maxDaily * 100)}%`, backgroundColor: theme.colors.primary}]} /></View>
                    <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 8}}>{day.created_at__date.slice(5)}</Text>
                  </View>;
                })}
              </View>
            ) : <Text style={{color: theme.colors.onSurfaceVariant, marginTop: spacing.md}}>Les visites et les consultations apparaîtront ici.</Text>}
          </View>
          <Text style={[styles.metricsFootnote, {color: theme.colors.onSurfaceVariant}]}>Les vues sont comptées sur le site client. Les commandes apparaissent aussi dans « Commandes clients ».</Text>
        </ScrollView>
      )}
    </View>
  );
}

function MetricCard({label, value, icon, theme}: {label: string; value: number; icon: string; theme: MD3Theme}) {
  return (
    <View style={[styles.metricCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
      <View style={[styles.metricIcon, {backgroundColor: theme.colors.primaryContainer}]}><Icon source={icon} size={19} color={theme.colors.primary} /></View>
      <Text variant="headlineSmall" style={{color: theme.colors.onSurface, fontWeight: '900', marginTop: 12}}>{value.toLocaleString('fr-FR')}</Text>
      <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: 2}}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  content: {padding: spacing.md, paddingBottom: 130, gap: spacing.md},
  accessDenied: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl},
  heading: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs},
  storeIcon: {width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: radii.lg},
  publishCard: {padding: spacing.md, borderWidth: 1, borderRadius: radii.lg},
  publishTop: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  productCard: {padding: spacing.md, borderWidth: 1, borderRadius: radii.lg},
  productSearchRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm},
  productSearchInput: {flex: 1},
  productList: {marginTop: spacing.xs},
  storeProductRow: {minHeight: 69, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth},
  productThumb: {width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md},
  productThumbImage: {width: 38, height: 38, borderRadius: radii.md},
  storeProductInfo: {flex: 1, minWidth: 0},
  statusPill: {flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, marginTop: spacing.md, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill},
  statusDot: {width: 7, height: 7, borderRadius: 4},
  detailsCard: {padding: spacing.md, borderWidth: 1, borderRadius: radii.lg},
  sectionTitle: {marginBottom: spacing.md},
  companyIdentity: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radii.md, marginBottom: spacing.md},
  descriptionInput: {minHeight: 94},
  saveButton: {alignSelf: 'flex-start', marginTop: spacing.sm},
  urlRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radii.md, padding: spacing.sm, marginTop: spacing.md},
  feedback: {fontSize: 12, fontWeight: '700'},
  analyticsHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginTop: spacing.md},
  periodSelector: {flexDirection: 'row', padding: 3, borderRadius: radii.pill},
  periodButton: {minWidth: 39, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, borderRadius: radii.pill},
  metricsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  metricCard: {width: '48%', minHeight: 124, flexGrow: 1, borderWidth: 1, borderRadius: radii.lg, padding: spacing.md},
  metricIcon: {width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md},
  metricsFootnote: {fontSize: 10, lineHeight: 15, marginTop: -spacing.xs},
  analyticsCard: {padding: spacing.md, borderWidth: 1, borderRadius: radii.lg},
  topProduct: {minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs},
  rank: {width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 9},
  chart: {height: 140, flexDirection: 'row', alignItems: 'flex-end', gap: 5, paddingTop: spacing.md},
  chartColumn: {flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 5},
  barTrack: {width: '100%', flex: 1, justifyContent: 'flex-end', overflow: 'hidden', borderRadius: 5, backgroundColor: 'rgba(84,172,191,.08)'},
  barFill: {width: '100%', minHeight: 3, borderRadius: 5},
});
