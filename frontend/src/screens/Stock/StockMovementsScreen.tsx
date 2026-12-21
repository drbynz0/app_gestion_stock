import React, {useCallback, useState} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Share,
} from 'react-native';
import {
  Text,
  FAB,
  Surface,
  useTheme,
  Portal,
  Modal,
  Button,
  TextInput,
  HelperText,
  Icon,
  Divider,
} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {MovementTypeBadge} from '@components/MovementTypeBadge';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';
import {AppFAB} from '@components/AppFAB';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {stockService} from '@api/services/stockService';
import {productService} from '@api/services/productService';
import {haptics} from '@utils/haptics';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {
  StockMovement,
  StockMovementType,
  Product,
  StockLocation,
} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifyError, notifySuccess} from '@utils/notifications';
import {spacing, radii, shadows, useDynamicColors} from '@theme/theme';
import {FilterMenuButton} from '@components/FilterMenuButton';

type Nav = DrawerNavigationProp<DrawerParamList, 'StockMovements'>;

const FILTER_TYPES: {label: string; value: StockMovementType | 'ALL'; icon: string}[] = [
  {label: 'Tous', value: 'ALL', icon: 'view-list'},
  {label: 'Entrées', value: 'RECEIPT', icon: 'arrow-down-bold'},
  {label: 'Sorties', value: 'ISSUE', icon: 'arrow-up-bold'},
  {label: 'Transferts', value: 'TRANSFER', icon: 'swap-horizontal'},
  {label: 'Ajustements', value: 'ADJUSTMENT', icon: 'tune-vertical'},
];

const MOVEMENT_TYPE_META: Record<StockMovementType, {label: string; icon: string; color: string}> = {
  RECEIPT: {label: 'Entrée (Réception)', icon: 'arrow-down-bold', color: '#6fc6e0'},
  ISSUE: {label: 'Sortie', icon: 'arrow-up-bold', color: '#FF4757'},
  TRANSFER: {label: 'Transfert', icon: 'swap-horizontal', color: '#00D2FF'},
  ADJUSTMENT: {label: 'Ajustement', icon: 'tune-vertical', color: '#FFA502'},
  INVENTORY: {label: 'Inventaire', icon: 'clipboard-check-outline', color: '#A55EEA'},
};

export function StockMovementsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<DrawerParamList, 'StockMovements'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const colors = useDynamicColors();

  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedType, setSelectedType] = useState<StockMovementType | 'ALL'>('ALL');
  const [query, setQuery] = useState(route.params?.searchQuery || '');
  React.useEffect(() => { if (route.params?.searchQuery) setQuery(route.params.searchQuery); }, [route.params?.searchQuery]);

  // Modal Nouveau Mouvement
  const [modalVisible, setModalVisible] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [locations, setLocations] = useState<StockLocation[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [movementType, setMovementType] = useState<StockMovementType>('RECEIPT');
  const [quantity, setQuantity] = useState('');
  const [fromLocId, setFromLocId] = useState<number | null>(null);
  const [toLocId, setToLocId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [prodQuery, setProdQuery] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanContext, setScanContext] = useState<'search' | 'dialog'>('search');

  const handleBarcodeScanned = (scannedCode: string) => {
    if (scanContext === 'search') {
      setQuery(scannedCode);
    } else {
      const match = products.find(
        p => p.code.toLowerCase() === scannedCode.toLowerCase().trim(),
      );
      if (match) {
        setSelectedProductId(match.id);
      } else {
        setFormError(`Aucun produit trouvé avec le code barres : ${scannedCode}`);
      }
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await stockService.listMovements();
      setMovements(data);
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

  const openNewMovementModal = async () => {
    setFormError(null);
    setQuantity('');
    setReason('');
    setReference('');
    setProdQuery('');
    try {
      const [prods, locs] = await Promise.all([
        productService.list(),
        stockService.listLocations(),
      ]);
      setProducts(prods);
      setLocations(locs);
      setSelectedProductId(null);
      if (locs.length > 0) {
        setToLocId(locs[0].id);
        if (locs.length > 1) setFromLocId(locs[1].id);
        else setFromLocId(locs[0].id);
      }
      setMovementType('RECEIPT');
      setModalVisible(true);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  };

  const handleCreateMovement = async () => {
    if (!selectedProductId) {
      setFormError('Veuillez sélectionner un produit.');
      return;
    }
    const qty = parseInt(quantity.trim(), 10);
    if (isNaN(qty) || qty <= 0) {
      setFormError('Veuillez saisir une quantité positive valide.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await stockService.createMovement({
        product_id: selectedProductId,
        movement_type: movementType,
        quantity: qty,
        from_location_id: fromLocId,
        to_location_id: toLocId,
        reason: reason.trim(),
        reference: reference.trim(),
      });
      haptics.notificationSuccess();
      notifySuccess('Mouvement de stock enregistré avec succès !');
      setModalVisible(false);
      load();
    } catch (err) {
      setFormError(extractErrorMessage(err, "Échec de l'enregistrement du mouvement."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'StockMovements') return;
    if (tab === 'Dashboard') navigation.navigate('Dashboard' as any);
    if (tab === 'Products') navigation.navigate('Products' as any);
    if (tab === 'Inventories') navigation.navigate('Inventories' as any);
    if (tab === 'More') navigation.openDrawer();
  };

  const receiptsCount = movements.filter(m => m.movement_type === 'RECEIPT').length;
  const issuesCount = movements.filter(m => m.movement_type === 'ISSUE').length;

  const filtered = movements.filter(m => {
    const matchType = selectedType === 'ALL' || m.movement_type === selectedType;
    const matchQuery =
      !query ||
      m.product?.name?.toLowerCase().includes(query.toLowerCase()) ||
      m.product?.code?.toLowerCase().includes(query.toLowerCase()) ||
      m.reference?.toLowerCase().includes(query.toLowerCase()) ||
      m.reason?.toLowerCase().includes(query.toLowerCase());
    return matchType && matchQuery && (!route.params?.focusId || m.id === route.params.focusId);
  });

  const selectedProduct = products.find(p => p.id === selectedProductId);
  const filteredProducts = prodQuery
    ? products.filter(p =>
        p.name.toLowerCase().includes(prodQuery.toLowerCase()) ||
        p.code.toLowerCase().includes(prodQuery.toLowerCase()),
      )
    : products;

  const needsFromLoc = movementType === 'ISSUE' || movementType === 'TRANSFER';
  const needsToLoc = movementType === 'RECEIPT' || movementType === 'TRANSFER';

  const handleExportCsv = async () => {
    try {
      const csvText = await stockService.exportMovementsCsv();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csvText], {type: 'text/csv;charset=utf-8;'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'mouvements_stock.csv';
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({
          title: 'Export mouvements de stock (CSV)',
          message: csvText,
        });
      }
    } catch (err) {
      notifyError('Export impossible', extractErrorMessage(err));
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.background}}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Mouvements de stock"
        onBack={() => navigation.navigate('GlobalSearch')}
      />

      <View style={[styles.headerTitleWrap, {backgroundColor: theme.colors.background, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]}>
        <View style={{flex: 1}}>
          <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
            Mouvements de Stock
          </Text>
          <Text variant="bodySmall" style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            Flux d'entrées, sorties et transferts en direct
          </Text>
        </View>
        <Pressable
          onPress={handleExportCsv}
          style={({pressed}) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: radii.pill,
              borderWidth: 1,
              borderColor: 'rgba(0, 229, 153, 0.35)',
              backgroundColor: '#6fc6e01f',
            },
            pressed && {opacity: 0.75},
          ]}>
          <Icon source="file-delimited-outline" size={16} color="#6fc6e0" />
          <Text style={{color: '#6fc6e0', fontWeight: '700', fontSize: 12}}>CSV</Text>
        </Pressable>
      </View>

      {/* Métriques */}
      <View style={styles.statsStrip}>
        <Surface style={[styles.statBox, {backgroundColor: theme.colors.surface}]} elevation={0}>
          <Icon source="arrow-down-bold" size={16} color={colors.primary} />
          <Text style={[styles.statNum, {color: colors.primary}]}>+{receiptsCount}</Text>
          <Text style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>Entrées</Text>
        </Surface>
        <Surface style={[styles.statBox, {backgroundColor: theme.colors.surface}]} elevation={0}>
          <Icon source="arrow-up-bold" size={16} color={colors.danger} />
          <Text style={[styles.statNum, {color: colors.danger}]}>-{issuesCount}</Text>
          <Text style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>Sorties</Text>
        </Surface>
        <Surface style={[styles.statBox, {backgroundColor: theme.colors.surface}]} elevation={0}>
          <Icon source="swap-horizontal" size={16} color={colors.secondary} />
          <Text style={[styles.statNum, {color: colors.secondary}]}>{movements.length}</Text>
          <Text style={[styles.statLabel, {color: theme.colors.onSurfaceVariant}]}>Total flux</Text>
        </Surface>
      </View>

      {/* Barre de recherche avec Scan */}
      <View style={styles.searchWrapRow}>
          <Pressable
            onPress={() => {
              setScanContext('search');
              setScannerOpen(true);
            }}
            style={({pressed}) => [
              styles.scanIconBtn,
              {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder},
              pressed && {opacity: 0.8},
            ]}>
            <Icon source="barcode-scan" size={20} color={colors.primary} />
          </Pressable>
      </View>

      {/* Filtres */}
      <View style={styles.filtersScroll}>
        <FilterMenuButton
          icon="filter-variant"
          accessibilityLabel="Filtrer les mouvements de stock"
          value={selectedType}
          options={FILTER_TYPES}
          onSelect={v => setSelectedType(v as any)}
        />
      </View>

      {/* Contenu */}
      {loading && movements.length === 0 ? (
        <SkeletonList count={5} />
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="swap-horizontal-bold"
          title="Aucun mouvement"
          description={
            query || selectedType !== 'ALL'
              ? 'Aucun mouvement ne correspond aux filtres.'
              : 'Enregistrez votre première entrée ou sortie de stock.'
          }
        />
      ) : (
        <FlatList
          key={route.params?.focusId ? `search-${route.params.focusId}` : 'movements'}
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          renderItem={({item, index}) => (
            <MovementCard movement={item} isFirst={index === 0} isLast={index === filtered.length - 1} />
          )}
        />
      )}

      <AppFAB onPress={openNewMovementModal} />

      {/* Modal Nouveau Mouvement — plein écran */}
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => !submitting && setModalVisible(false)}
          contentContainerStyle={[
            styles.modal,
            {backgroundColor: theme.colors.background},
          ]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{flex: 1}}>
            {/* En-tête modal */}
            <View style={[styles.modalHeader, {borderBottomColor: theme.colors.outline, backgroundColor: theme.colors.surface}]}>
              <Pressable
                onPress={() => !submitting && setModalVisible(false)}
                style={({pressed}) => [styles.modalCloseBtn, {borderColor: theme.colors.outline}, pressed && {opacity: 0.7}]}>
                <Icon source="close" size={20} color={theme.colors.onSurface} />
              </Pressable>
              <View style={{flex: 1, paddingHorizontal: spacing.md}}>
                <Text style={[styles.modalTitle, {color: theme.colors.onSurface}]}>
                  Enregistrer un mouvement
                </Text>
                <Text style={[styles.modalSubtitle, {color: theme.colors.onSurfaceVariant}]}>
                  Renseignez les informations du flux de stock
                </Text>
              </View>
              <Pressable
                onPress={handleCreateMovement}
                disabled={submitting}
                style={({pressed}) => [
                  styles.modalSaveBtn,
                  {backgroundColor: colors.primary},
                  pressed && {opacity: 0.8},
                  submitting && {opacity: 0.6},
                ]}>
                {submitting
                  ? <Icon source="loading" size={18} color={colors.onPrimary} />
                  : <Icon source="check" size={18} color={colors.onPrimary} />}
                <Text style={[styles.modalSaveBtnText, {color: colors.onPrimary}]}>
                  {submitting ? 'Envoi...' : 'Valider'}
                </Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled">

              {/* Section 1 : Type d'opération */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.sectionHeader}>
                  <Icon source="swap-vertical" size={18} color={colors.secondary} />
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Type d'opération</Text>
                </View>
                <View style={styles.typeGrid}>
                  {(['RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT'] as StockMovementType[]).map(t => {
                    const meta = MOVEMENT_TYPE_META[t];
                    const isSelected = movementType === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => setMovementType(t)}
                        style={[
                          styles.typeCard,
                          {
                            backgroundColor: isSelected ? `${meta.color}1A` : theme.colors.surfaceVariant,
                            borderColor: isSelected ? meta.color : theme.colors.outline,
                          },
                        ]}>
                        <Icon source={meta.icon} size={22} color={isSelected ? meta.color : theme.colors.onSurfaceVariant} />
                        <Text style={[
                          styles.typeCardLabel,
                          {color: isSelected ? meta.color : theme.colors.onSurfaceVariant},
                        ]}>
                          {meta.label.split('(')[0].trim()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Section 2 : Article */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={[styles.sectionHeader, {justifyContent: 'space-between'}]}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                    <Icon source="package-variant" size={18} color={colors.primary} />
                    <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Article concerné</Text>
                  </View>
                  <Pressable
                    onPress={() => {setScanContext('dialog'); setScannerOpen(true);}}
                    style={[styles.scanPill, {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder}]}>
                    <Icon source="barcode-scan" size={14} color={colors.primary} />
                    <Text style={[styles.scanPillText, {color: colors.primary}]}>Scanner</Text>
                  </Pressable>
                </View>

                {selectedProduct && (
                  <View style={[styles.selectedProductBadge, {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder}]}>
                    <Icon source="package-variant-closed" size={16} color={colors.primary} />
                    <View style={{flex: 1}}>
                      <Text style={[styles.selectedProductName, {color: colors.primary}]}>{selectedProduct.name}</Text>
                      <Text style={[styles.selectedProductSub, {color: theme.colors.onSurfaceVariant}]}>
                        {selectedProduct.code} · Stock actuel : {selectedProduct.stock}
                      </Text>
                    </View>
                    <Pressable onPress={() => setSelectedProductId(null)}>
                      <Icon source="close-circle" size={18} color={colors.primary} />
                    </Pressable>
                  </View>
                )}

                <TextInput
                  mode="outlined"
                  dense
                  label="Rechercher un produit..."
                  value={prodQuery}
                  onChangeText={setProdQuery}
                  left={<TextInput.Icon icon="magnify" />}
                  style={{marginBottom: spacing.xs}}
                />

                <View style={[styles.productList, {borderColor: theme.colors.outline}]}>
                  {filteredProducts.slice(0, 8).map(p => (
                    <Pressable
                      key={p.id}
                      onPress={() => {setSelectedProductId(p.id); setProdQuery('');}}
                      style={[
                        styles.productRow,
                        {borderBottomColor: theme.colors.outline},
                        p.id === selectedProductId && {backgroundColor: colors.primaryBg},
                      ]}>
                      <View style={{flex: 1}}>
                        <Text style={[styles.productRowName, {color: p.id === selectedProductId ? colors.primary : theme.colors.onSurface}]}>
                          {p.name}
                        </Text>
                        <Text style={[styles.productRowCode, {color: theme.colors.onSurfaceVariant}]}>
                          {p.code} · Stock : {p.stock}
                        </Text>
                      </View>
                      {p.id === selectedProductId && (
                        <Icon source="check-circle" size={18} color={colors.primary} />
                      )}
                    </Pressable>
                  ))}
                  {filteredProducts.length === 0 && (
                    <Text style={[styles.noResultText, {color: theme.colors.onSurfaceVariant}]}>
                      Aucun produit trouvé
                    </Text>
                  )}
                  {filteredProducts.length > 8 && (
                    <Text style={[styles.noResultText, {color: theme.colors.onSurfaceVariant}]}>
                      +{filteredProducts.length - 8} résultats — affinez la recherche
                    </Text>
                  )}
                </View>
              </View>

              {/* Section 3 : Quantité */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.sectionHeader}>
                  <Icon source="counter" size={18} color={colors.warning} />
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Quantité</Text>
                </View>
                <View style={styles.qtyRow}>
                  <Pressable
                    onPress={() => setQuantity(q => String(Math.max(0, (parseInt(q) || 0) - 1)))}
                    style={[styles.qtyBtn, {borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant}]}>
                    <Icon source="minus" size={20} color={theme.colors.onSurface} />
                  </Pressable>
                  <TextInput
                    mode="outlined"
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="number-pad"
                    style={styles.qtyInput}
                    contentStyle={{textAlign: 'center', fontSize: 22, fontWeight: '800'}}
                    placeholder="0"
                  />
                  <Pressable
                    onPress={() => setQuantity(q => String((parseInt(q) || 0) + 1))}
                    style={[styles.qtyBtn, {borderColor: colors.primaryBorder, backgroundColor: colors.primaryBg}]}>
                    <Icon source="plus" size={20} color={colors.primary} />
                  </Pressable>
                </View>
              </View>

              {/* Section 4 : Emplacements (selon type) */}
              {(needsFromLoc || needsToLoc) && locations.length > 0 && (
                <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                  <View style={styles.sectionHeader}>
                    <Icon source="warehouse" size={18} color={colors.purple} />
                    <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Emplacements</Text>
                  </View>

                  {needsFromLoc && (
                    <View style={styles.locSection}>
                      <Text style={[styles.locLabel, {color: theme.colors.onSurfaceVariant}]}>Source</Text>
                      <View style={styles.locGrid}>
                        {locations.map(l => (
                          <Pressable
                            key={l.id}
                            onPress={() => setFromLocId(l.id)}
                            style={[
                              styles.locChip,
                              {
                                borderColor: fromLocId === l.id ? colors.dangerBg : theme.colors.outline,
                                backgroundColor: fromLocId === l.id ? 'rgba(255,71,87,0.08)' : theme.colors.surfaceVariant,
                              },
                            ]}>
                            <Icon source="arrow-up-circle-outline" size={14} color={fromLocId === l.id ? colors.danger : theme.colors.onSurfaceVariant} />
                            <Text style={[styles.locChipText, {color: fromLocId === l.id ? colors.danger : theme.colors.onSurfaceVariant}]}>
                              {l.name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}

                  {needsToLoc && (
                    <View style={[styles.locSection, needsFromLoc && {marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.outline}]}>
                      <Text style={[styles.locLabel, {color: theme.colors.onSurfaceVariant}]}>Destination</Text>
                      <View style={styles.locGrid}>
                        {locations.map(l => (
                          <Pressable
                            key={l.id}
                            onPress={() => setToLocId(l.id)}
                            style={[
                              styles.locChip,
                              {
                                borderColor: toLocId === l.id ? colors.primaryBorder : theme.colors.outline,
                                backgroundColor: toLocId === l.id ? colors.primaryBg : theme.colors.surfaceVariant,
                              },
                            ]}>
                            <Icon source="arrow-down-circle-outline" size={14} color={toLocId === l.id ? colors.primary : theme.colors.onSurfaceVariant} />
                            <Text style={[styles.locChipText, {color: toLocId === l.id ? colors.primary : theme.colors.onSurfaceVariant}]}>
                              {l.name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Section 5 : Référence & Motif */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.sectionHeader}>
                  <Icon source="note-text-outline" size={18} color={colors.secondary} />
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Référence & Motif</Text>
                </View>
                <TextInput
                  mode="outlined"
                  label="Référence (ex: BL-9842, Facture 12)"
                  value={reference}
                  onChangeText={setReference}
                  style={{marginBottom: spacing.sm}}
                />
                <TextInput
                  mode="outlined"
                  label="Motif / Commentaire (optionnel)"
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  numberOfLines={2}
                />
              </View>

              {formError && (
                <View style={[styles.errorBox, {backgroundColor: colors.dangerBg}]}>
                  <Icon source="alert-circle-outline" size={16} color={colors.danger} />
                  <HelperText type="error" style={{flex: 1}}>{formError}</HelperText>
                </View>
              )}

              <View style={{height: 40}} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </Portal>

      <FloatingBottomNav activeTab="StockMovements" onTabPress={handleTabPress} visible={chromeVisible} />

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScanned}
        title={scanContext === 'search' ? 'Filtrer par code-barres' : 'Sélectionner article'}
        subtitle={
          scanContext === 'search'
            ? 'Visez le code pour afficher ses flux de stock'
            : 'Visez le code-barres du produit à mouvementer'
        }
      />
    </View>
  );
}

function MovementCard({movement, isFirst, isLast}: {movement: StockMovement; isFirst: boolean; isLast: boolean}) {
  const meta = MOVEMENT_TYPE_META[movement.movement_type];
  const dt = new Date(movement.created_at);
  const timeStr = dt.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});

  const isReceipt = movement.movement_type === 'RECEIPT';
  const isIssue = movement.movement_type === 'ISSUE';
  const sign = isReceipt ? '+' : isIssue ? '-' : '±';
  const iconName = isReceipt ? 'arrow-down-bold' : isIssue ? 'arrow-up-bold' : 'swap-horizontal';

  const locText = movement.to_location?.name
    ? `Vers: ${movement.to_location.name}`
    : movement.from_location?.name
    ? `Depuis: ${movement.from_location.name}`
    : 'Dépôt principal';

  return (
    <SwipeableRow
      isFirst={isFirst}
      isLast={isLast}
      editLabel="Détails"
      onEdit={() => {}}
      onDelete={() => {}}
      deleteTitle="Supprimer le flux"
      deleteMessage="Les flux de stock sont conservés pour l'audit et la traçabilité.">
      <GmailListItem
        avatar={{
          icon: iconName,
          backgroundColor: `${meta.color}22`,
          color: meta.color,
        }}
        title={movement.product?.name || `Produit #${movement.product?.id || '—'}`}
        timeOrMeta={timeStr}
        hasDot={isReceipt}
        dotColor={meta.color}
        subtitle={`${sign}${movement.quantity} unités ${movement.product?.code ? `· Réf: ${movement.product.code}` : ''}`}
        snippet={`${locText}${movement.reason ? ` · Motif: ${movement.reason}` : ''}`}
        badge={{
          label: meta.label.toUpperCase(),
          color: meta.color,
          backgroundColor: `${meta.color}20`,
        }}
        badge2={{
          label: `${sign}${movement.quantity}`,
          color: meta.color,
          backgroundColor: `${meta.color}15`,
        }}
        rightAction={{
          icon: 'star-outline',
          activeIcon: 'star',
          activeColor: '#F59E0B',
          accessibilityLabel: 'Marquer ce mouvement',
        }}
        onPress={() => {}}
      />
    </SwipeableRow>
  );
}

const styles = StyleSheet.create<any>({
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
  statsStrip: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  statBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 3,
  },
  statNum: {
    fontWeight: '900',
    fontSize: 16,
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  filtersScroll: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  list: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: 0,
  },
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timestamp: {
    fontSize: 11,
  },
  cardBody: {
    marginTop: 4,
  },
  productName: {
    fontWeight: '800',
  },
  productCode: {
    marginTop: 2,
    fontSize: 11,
  },
  ref: {
    marginTop: 4,
    fontWeight: '700',
  },
  reason: {
    marginTop: 2,
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
  location: {
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  scanIconBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  // Modal styles
  modal: {
    flex: 1,
    margin: 0,
    borderRadius: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 52,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalTitle: {
    fontWeight: '800',
    fontSize: 16,
  },
  modalSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  modalSaveBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
  modalScroll: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalSection: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontWeight: '800',
    fontSize: 14,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    gap: 6,
  },
  typeCardLabel: {
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
  },
  selectedProductBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  selectedProductName: {
    fontWeight: '800',
    fontSize: 13,
  },
  selectedProductSub: {
    fontSize: 11,
    marginTop: 2,
  },
  productList: {
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: 240,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  productRowName: {
    fontWeight: '700',
    fontSize: 13,
  },
  productRowCode: {
    fontSize: 11,
    marginTop: 1,
  },
  noResultText: {
    textAlign: 'center',
    padding: spacing.md,
    fontSize: 12,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  qtyBtn: {
    width: 48,
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    flex: 1,
    height: 52,
  },
  locSection: {},
  locLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  locGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  locChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  locChipText: {
    fontWeight: '700',
    fontSize: 12,
  },
  scanPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  scanPillText: {
    fontWeight: '800',
    fontSize: 11,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
});
