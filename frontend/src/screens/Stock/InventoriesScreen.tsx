import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, RefreshControl, Pressable, Platform, ScrollView, KeyboardAvoidingView} from 'react-native';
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
  Switch,
} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {stockService} from '@api/services/stockService';
import {InventorySession, Warehouse} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {spacing, radii, shadows, useDynamicColors} from '@theme/theme';
import {useWatched} from '@hooks/useWatched';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {notifySuccess} from '@utils/notifications';

type Nav = DrawerNavigationProp<DrawerParamList, 'Inventories'>;

export function InventoriesScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<DrawerParamList, 'Inventories'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const colors = useDynamicColors();

  const [inventories, setInventories] = useState<InventorySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const {isWatching, toggle: toggleWatch} = useWatched();

  // Dialog Nouvel Inventaire
  const [dialogVisible, setDialogVisible] = useState(false);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [inventoryName, setInventoryName] = useState('');
  const [isBlind, setIsBlind] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Vue détail d'un inventaire
  const [activeSession, setActiveSession] = useState<InventorySession | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await stockService.listInventories();
      setInventories(data);
      if (route.params?.focusInventoryId) {
        setActiveSession(data.find(item => item.id === route.params?.focusInventoryId) || null);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [route.params?.focusInventoryId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openNewInventoryDialog = async () => {
    setFormError(null);
    try {
      const whList = await stockService.listWarehouses();
      setWarehouses(whList);
      if (whList.length > 0) setSelectedWarehouseId(whList[0].id);
      setInventoryName(`Inventaire du ${new Date().toLocaleDateString('fr-FR')}`);
      setDialogVisible(true);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  };

  const handleCreateInventory = async () => {
    if (!selectedWarehouseId) {
      setFormError('Veuillez sélectionner un entrepôt.');
      return;
    }
    if (!inventoryName.trim()) {
      setFormError("Veuillez saisir un nom pour l'inventaire.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const created = await stockService.createInventory({
        warehouse_id: selectedWarehouseId,
        name: inventoryName.trim(),
        is_blind: isBlind,
      });
      setDialogVisible(false);
      notifySuccess('Inventaire créé avec succès !');
      load();
      setActiveSession(created);
    } catch (err) {
      setFormError(extractErrorMessage(err, "Impossible de créer la session d'inventaire."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDetail = async (session: InventorySession) => {
    try {
      const detailed = await stockService.getInventory(session.id);
      setActiveSession(detailed);
    } catch (err) {
      setActiveSession(session);
    }
  };

  const handleCountLine = async (lineId: number, count: number) => {
    if (!activeSession) return;
    try {
      await stockService.countLine(activeSession.id, lineId, count);
      setActiveSession(prev => {
        if (!prev || !prev.lines) return prev;
        return {
          ...prev,
          lines: prev.lines.map(l => (l.id === lineId ? {...l, counted_quantity: count} : l)),
        };
      });
    } catch (err) {
      // rollback silencieux
    }
  };

  const handleValidateInventory = async () => {
    if (!activeSession) return;
    setSubmitting(true);
    try {
      const validated = await stockService.validateInventory(activeSession.id);
      setActiveSession(validated);
      load();
    } catch (err) {
      setFormError(extractErrorMessage(err, "Échec de validation de l'inventaire."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'Inventories') return;
    if (tab === 'Dashboard') navigation.navigate('Dashboard' as any);
    if (tab === 'Products') navigation.navigate('Products' as any);
    if (tab === 'StockMovements') navigation.navigate('StockMovements' as any);
    if (tab === 'More') navigation.openDrawer();
  };

  const selectedWh = warehouses.find(w => w.id === selectedWarehouseId);

  if (activeSession) {
    return (
      <View style={{flex: 1, backgroundColor: theme.colors.background}}>
        <ModernHeader
          showBack
          onBack={() => route.params?.fromSearch ? navigation.navigate('GlobalSearch') : setActiveSession(null)}
          title={activeSession.name}
        />
        <InventoryDetailView
          session={activeSession}
          onCount={handleCountLine}
          onValidate={handleValidateInventory}
          isValidating={submitting}
          onClose={() => setActiveSession(null)}
        />
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.background}}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Inventaires"
        onBack={() => navigation.navigate('GlobalSearch')}
      />

      <View style={[styles.headerTitleWrap, {backgroundColor: theme.colors.background}]}>
        <Text variant="headlineSmall" style={styles.pageTitle}>
          Inventaires Physiques
        </Text>
        <Text variant="bodySmall" style={styles.pageSubtitle}>
          Sessions de comptage et réconciliation automatique des écarts
        </Text>
      </View>

      {loading && inventories.length === 0 ? (
        <SkeletonList count={4} />
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : inventories.length === 0 ? (
        <EmptyState
          icon="clipboard-list-outline"
          title="Aucun inventaire"
          description="Lancez un comptage physique pour vérifier et ajuster votre stock réel."
        />
      ) : (
        <FlatList
          data={inventories}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          renderItem={({item, index}) => (
            <InventoryCard
              session={item}
              isFirst={index === 0}
              isLast={index === inventories.length - 1}
              onPress={() => handleOpenDetail(item)}
              isWatching={isWatching}
              toggleWatch={toggleWatch}
            />
          )}
        />
      )}

      <FAB
        icon="plus"
        label="Démarrer"
        style={[styles.fab, {backgroundColor: theme.colors.primary}]}
        color="#051A11"
        onPress={openNewInventoryDialog}
      />

      {/* Floating Island Bottom Navigation Dock */}
      <FloatingBottomNav activeTab="Inventories" onTabPress={handleTabPress} visible={chromeVisible} />

      {/* Modal Nouvel Inventaire — plein écran */}
      <Portal>
        <Modal
          visible={dialogVisible}
          onDismiss={() => !submitting && setDialogVisible(false)}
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
                onPress={() => !submitting && setDialogVisible(false)}
                style={({pressed}) => [
                  styles.modalCloseBtn,
                  {borderColor: theme.colors.outline},
                  pressed && {opacity: 0.7},
                ]}>
                <Icon source="close" size={20} color={theme.colors.onSurface} />
              </Pressable>
              <View style={{flex: 1, paddingHorizontal: spacing.md}}>
                <Text style={[styles.modalTitle, {color: theme.colors.onSurface}]}>
                  Nouvel inventaire
                </Text>
                <Text style={[styles.modalSubtitle, {color: theme.colors.onSurfaceVariant}]}>
                  Lancez un comptage physique de l'entrepôt
                </Text>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>

              {/* Info banner */}
              <Surface style={[styles.infoBanner, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
                <Icon source="information-outline" size={20} color={colors.secondary} />
                <Text style={[styles.infoBannerText, {color: theme.colors.onSurfaceVariant}]}>
                  Un instantané des stocks théoriques de l'entrepôt sera créé automatiquement pour préparer votre session de comptage.
                </Text>
              </Surface>

              {/* Sélection entrepôt */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.sectionHeader}>
                  <Icon source="warehouse" size={18} color={colors.primary} />
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Entrepôt à inventorier</Text>
                </View>

                <View style={styles.warehouseGrid}>
                  {warehouses.map(w => (
                    <Pressable
                      key={w.id}
                      onPress={() => setSelectedWarehouseId(w.id)}
                      style={[
                        styles.warehouseCard,
                        {
                          borderColor: selectedWarehouseId === w.id ? colors.primaryBorder : theme.colors.outline,
                          backgroundColor: selectedWarehouseId === w.id ? colors.primaryBg : theme.colors.surfaceVariant,
                        },
                      ]}>
                      <Icon
                        source="warehouse"
                        size={20}
                        color={selectedWarehouseId === w.id ? colors.primary : theme.colors.onSurfaceVariant}
                      />
                      <Text style={[
                        styles.warehouseCardName,
                        {color: selectedWarehouseId === w.id ? colors.primary : theme.colors.onSurface},
                      ]}>
                        {w.name}
                      </Text>
                      {w.code && (
                        <Text style={[styles.warehouseCardCode, {color: theme.colors.onSurfaceVariant}]}>
                          {w.code}
                        </Text>
                      )}
                      {selectedWarehouseId === w.id && (
                        <Icon source="check-circle" size={16} color={colors.primary} />
                      )}
                    </Pressable>
                  ))}
                  {warehouses.length === 0 && (
                    <Text style={[styles.noDataText, {color: theme.colors.onSurfaceVariant}]}>
                      Aucun entrepôt disponible
                    </Text>
                  )}
                </View>
              </View>

              {/* Nom de la session */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
                <View style={styles.sectionHeader}>
                  <Icon source="clipboard-text-outline" size={18} color={colors.purple} />
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Nom de la session</Text>
                </View>
                <TextInput
                  mode="outlined"
                  label="Nom de la session d'inventaire"
                  value={inventoryName}
                  onChangeText={setInventoryName}
                  placeholder={`Inventaire du ${new Date().toLocaleDateString('fr-FR')}`}
                />
                <Text style={[styles.fieldHint, {color: theme.colors.onSurfaceVariant}]}>
                  Le nom est pré-rempli avec la date du jour — modifiable.
                </Text>
              </View>

              {/* Option Inventaire à l'aveugle */}
              <View style={[styles.modalSection, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}]}>
                <View style={{flex: 1, paddingRight: spacing.md}}>
                  <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Inventaire à l'aveugle</Text>
                  <Text style={[styles.fieldHint, {color: theme.colors.onSurfaceVariant}]}>
                    Masque le stock théorique pendant le comptage pour éviter tout biais.
                  </Text>
                </View>
                <Switch value={isBlind} onValueChange={setIsBlind} color={colors.primary} />
              </View>

              {formError && (
                <View style={[styles.errorBox, {backgroundColor: colors.dangerBg}]}>
                  <Icon source="alert-circle-outline" size={16} color={colors.danger} />
                  <HelperText type="error" style={{flex: 1}}>{formError}</HelperText>
                </View>
              )}

              {/* Bouton démarrer */}
              <Pressable
                onPress={handleCreateInventory}
                disabled={submitting || !selectedWarehouseId}
                style={({pressed}) => [
                  styles.startBtn,
                  {backgroundColor: colors.primary},
                  pressed && {opacity: 0.85},
                  (submitting || !selectedWarehouseId) && {opacity: 0.5},
                ]}>
                <Icon source={submitting ? 'loading' : 'clipboard-check-outline'} size={20} color={colors.onPrimary} />
                <Text style={[styles.startBtnText, {color: colors.onPrimary}]}>
                  {submitting ? 'Création en cours...' : 'Démarrer la session'}
                </Text>
              </Pressable>

              <View style={{height: 40}} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </Portal>
    </View>
  );
}

function InventoryCard({
  session,
  isFirst,
  isLast,
  onPress,
  isWatching,
  toggleWatch,
}: {
  session: InventorySession;
  isFirst: boolean;
  isLast: boolean;
  onPress: () => void;
  isWatching: (type: 'inventory', id: number) => boolean;
  toggleWatch: (type: 'inventory', id: number, label: string, meta?: string) => void;
}) {
  const isValidated = session.status === 'VALIDATED';
  const dt = new Date(session.created_at);
  const dateStr = dt.toLocaleDateString('fr-FR', {day: '2-digit', month: 'short'});

  return (
    <SwipeableRow
      isFirst={isFirst}
      isLast={isLast}
      editLabel={isValidated ? 'Consulter' : 'Compter'}
      onEdit={onPress}
      onDelete={() => {}}
      deleteTitle="Archiver"
      deleteMessage="Cette session d'inventaire est conservée pour la traçabilité des stocks.">
      <GmailListItem
        avatar={{
          icon: isValidated ? 'clipboard-check-outline' : 'clipboard-edit-outline',
          backgroundColor: isValidated ? 'rgba(0, 229, 153, 0.16)' : 'rgba(0, 210, 255, 0.16)',
          color: isValidated ? '#6fc6e0' : '#00D2FF',
        }}
        title={session.name}
        timeOrMeta={dateStr}
        hasDot={!isValidated}
        dotColor="#00D2FF"
        subtitle={`Entrepôt : ${session.warehouse?.name || 'Central'}`}
        snippet={isValidated ? 'Rapport d’inventaire validé' : 'Comptage physique en cours'}
        badge={{
          label: isValidated ? 'VALIDÉ' : 'EN COURS',
          color: isValidated ? '#6fc6e0' : '#00D2FF',
          backgroundColor: isValidated ? 'rgba(0, 229, 153, 0.14)' : 'rgba(0, 210, 255, 0.14)',
        }}
        rightAction={{
          icon: 'star-outline',
          activeIcon: 'star',
          active: isWatching('inventory', session.id),
          activeColor: '#F59E0B',
          onPress: () => toggleWatch('inventory', session.id, session.name, session.warehouse?.name || ''),
          accessibilityLabel: `Favori ${session.name}`,
        }}
        onPress={onPress}
      />
    </SwipeableRow>
  );
}

function InventoryDetailView({
  session,
  onCount,
  onValidate,
  isValidating,
  onClose,
}: {
  session: InventorySession;
  onCount: (lineId: number, count: number) => void;
  onValidate: () => void;
  isValidating: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const colors = useDynamicColors();
  const isValidated = session.status === 'VALIDATED';
  const lines = session.lines || [];
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleScanBarcode = (code: string) => {
    const line = lines.find(
      l => l.product?.code?.toLowerCase() === code.toLowerCase().trim(),
    );
    if (line) {
      const current = line.counted_quantity ?? (line.expected_quantity ?? 0);
      onCount(line.id, current + 1);
    }
  };

  return (
    <View style={{flex: 1, padding: spacing.md}}>
      <Surface
        style={[
          styles.sessionBanner,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outline,
            borderLeftWidth: 3,
            borderLeftColor: colors.primary,
          },
        ]}
        elevation={0}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
          <View style={{flex: 1}}>
            <Text variant="titleMedium" style={{fontWeight: '800', color: theme.colors.onSurface}}>
              {session.name}
            </Text>
            <Text variant="bodySmall" style={{opacity: 0.5, color: theme.colors.onSurface}}>
              {isValidated ? 'Session clôturée & stocks réconciliés' : 'Comptage physique en cours'}
            </Text>
          </View>

          {!isValidated && (
            <Pressable
              onPress={() => setScannerOpen(true)}
              style={({pressed}) => [
                styles.scanBannerBtn,
                {backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder},
                pressed && {opacity: 0.8},
              ]}>
              <Icon source="barcode-scan" size={16} color={colors.primary} />
              <Text style={[styles.scanBannerBtnText, {color: colors.primary}]}>Scan comptage</Text>
            </Pressable>
          )}
        </View>
      </Surface>

      <FlatList
        data={lines}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.detailList}
        renderItem={({item}) => {
          const isHiddenBlind = item.expected_quantity === null;
          const expected = item.expected_quantity ?? 0;
          const counted = item.counted_quantity ?? (isHiddenBlind ? 0 : expected);
          const diff = counted - expected;

          return (
            <Surface
              style={[
                styles.lineCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outline,
                  borderLeftWidth: 3,
                  borderLeftColor: isHiddenBlind
                    ? theme.colors.outline
                    : diff === 0
                    ? theme.colors.outline
                    : diff > 0
                    ? colors.primary
                    : colors.danger,
                },
              ]}
              elevation={0}>
              <View style={{flex: 1}}>
                <Text variant="titleSmall" style={{fontWeight: '800', color: theme.colors.onSurface}}>
                  {item.product?.name || `Produit #${item.product?.id}`}
                </Text>
                <Text variant="bodySmall" style={{opacity: 0.5, color: theme.colors.onSurface}}>
                  Emplacement : {item.location?.name}
                </Text>
                <View style={styles.qtyRow}>
                  <Text variant="bodySmall" style={{fontWeight: '600', opacity: 0.8, color: theme.colors.onSurface}}>
                    {isHiddenBlind ? 'Théorique : Masqué (aveugle)' : `Théorique : ${expected}`}
                  </Text>
                  {!isHiddenBlind && (
                    <View
                      style={[
                        styles.diffBadge,
                        {
                          backgroundColor:
                            diff === 0
                              ? 'rgba(255, 255, 255, 0.06)'
                              : diff > 0
                              ? colors.primaryBg
                              : colors.dangerBg,
                        },
                      ]}>
                      <Text
                        variant="labelSmall"
                        style={{
                          fontWeight: '800',
                          color: diff === 0 ? theme.colors.onSurfaceVariant : diff > 0 ? colors.primary : colors.danger,
                        }}>
                        Écart : {diff > 0 ? `+${diff}` : diff}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {!isValidated && (
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => onCount(item.id, Math.max(0, counted - 1))}
                    style={[styles.stepBtn, {borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant}]}>
                    <Icon source="minus" size={18} color={colors.danger} />
                  </Pressable>
                  <Text variant="titleMedium" style={[styles.stepVal, {color: theme.colors.onSurface}]}>
                    {counted}
                  </Text>
                  <Pressable
                    onPress={() => onCount(item.id, counted + 1)}
                    style={[styles.stepBtn, {borderColor: colors.primaryBorder, backgroundColor: colors.primaryBg}]}>
                    <Icon source="plus" size={18} color={colors.primary} />
                  </Pressable>
                </View>
              )}
            </Surface>
          );
        }}
      />

      {!isValidated && (
        <Surface style={[styles.floatingBottom, {backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline}]} elevation={0}>
          <Pressable
            onPress={onValidate}
            disabled={isValidating}
            style={({pressed}) => [
              styles.validateBtn,
              {backgroundColor: colors.primary},
              pressed && {opacity: 0.85},
              isValidating && {opacity: 0.6},
            ]}>
            <Icon source={isValidating ? 'loading' : 'check-bold'} size={20} color={colors.onPrimary} />
            <Text style={[styles.validateBtnText, {color: colors.onPrimary}]}>
              {isValidating ? 'Validation en cours...' : 'Valider et ajuster le stock'}
            </Text>
          </Pressable>
        </Surface>
      )}

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScanBarcode}
        title="Comptage par Code-Barres"
        subtitle="Chaque scan incrémente automatiquement le stock compté (+1)"
      />
    </View>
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
  list: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: 0,
  },
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  cardTitle: {
    fontWeight: '800',
    marginTop: 4,
  },
  cardSubtitle: {
    opacity: 0.5,
    marginTop: 2,
    fontSize: 11,
  },
  cardFooter: {
    marginTop: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  selectBtn: {
    borderRadius: radii.sm,
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  sessionBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  detailList: {
    paddingBottom: 100,
  },
  lineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  diffBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.xs,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontWeight: '900',
    minWidth: 32,
    textAlign: 'center',
  },
  floatingBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    borderTopWidth: 1,
  },
  validateBtn: {
    borderRadius: radii.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  validateBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
  scanBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  scanBannerBtnText: {
    fontWeight: '800',
    fontSize: 12,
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
  modalScroll: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  modalSection: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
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
  warehouseGrid: {
    gap: 8,
  },
  warehouseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.lg,
    borderWidth: 1.5,
  },
  warehouseCardName: {
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
  },
  warehouseCardCode: {
    fontSize: 11,
  },
  noDataText: {
    textAlign: 'center',
    padding: spacing.md,
    fontSize: 12,
  },
  fieldHint: {
    fontSize: 11,
    marginTop: 6,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  startBtn: {
    height: 52,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
    ...shadows.glowGreen,
  },
  startBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
});
