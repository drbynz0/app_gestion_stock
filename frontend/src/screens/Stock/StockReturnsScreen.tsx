import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, RefreshControl, ScrollView, Pressable} from 'react-native';
import {
  Text,
  Chip,
  useTheme,
  Portal,
  Dialog,
  Button,
  TextInput,
  HelperText,
} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {GmailListItem} from '@components/GmailListItem';
import {AppFAB} from '@components/AppFAB';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {stockService} from '@api/services/stockService';
import {productService} from '@api/services/productService';
import {extractErrorMessage} from '@api/client';
import {
  Product,
  StockReturn,
  StockReturnCondition,
  StockReturnType,
} from '@app-types/models';
import {spacing, radii} from '@theme/theme';
import {format} from 'date-fns';
import {fr} from 'date-fns/locale';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {notifySuccess} from '@utils/notifications';
import {FilterMenuButton} from '@components/FilterMenuButton';

type Nav = DrawerNavigationProp<DrawerParamList, 'StockReturns'>;

const CONDITION_LABEL: Record<StockReturnCondition, string> = {
  RESTOCK: 'Réintégrable',
  DAMAGED: 'Endommagé / Quarantaine',
  RETURN_TO_SUPPLIER: 'Retour fournisseur',
  SCRAP: 'Mise au rebut',
};

const CONDITION_COLOR: Record<StockReturnCondition, string> = {
  RESTOCK: '#6fc6e0',
  DAMAGED: '#FFA502',
  RETURN_TO_SUPPLIER: '#00D2FF',
  SCRAP: '#FF4757',
};

export function StockReturnsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<DrawerParamList, 'StockReturns'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();

  const [returns, setReturns] = useState<StockReturn[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filterType, setFilterType] = useState<'ALL' | StockReturnType>('ALL');

  // Modal nouveau retour
  const [modalOpen, setModalOpen] = useState(false);
  const [returnType, setReturnType] = useState<StockReturnType>('CUSTOMER');
  const [condition, setCondition] = useState<StockReturnCondition>('RESTOCK');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [retData, prodData] = await Promise.all([
        stockService.listReturns(),
        productService.list().catch(() => []),
      ]);
      setReturns(retData);
      setProducts(prodData);
      if (!selectedProductId && prodData.length > 0) {
        setSelectedProductId(prodData[0].id);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [selectedProductId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleCreate = async () => {
    if (!selectedProductId) {
      setFormError('Veuillez sélectionner un produit.');
      return;
    }
    const qty = parseInt(quantity, 10);
    if (!qty || qty <= 0) {
      setFormError('La quantité doit être supérieure à 0.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await stockService.createReturn({
        product_id: selectedProductId,
        return_type: returnType,
        condition,
        quantity: qty,
        reference: reference.trim(),
        reason: reason.trim(),
      });
      setModalOpen(false);
      notifySuccess('Retour de stock enregistré avec succès !');
      setQuantity('1');
      setReference('');
      setReason('');
      load();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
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

  const filtered = returns.filter(item =>
    (filterType === 'ALL' || item.return_type === filterType) &&
    (!route.params?.focusReturnId || item.id === route.params.focusReturnId),
  );

  const availableConditions: StockReturnCondition[] =
    returnType === 'CUSTOMER'
      ? ['RESTOCK', 'DAMAGED', 'SCRAP']
      : ['RETURN_TO_SUPPLIER', 'SCRAP'];

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Retours & Quarantaine"
        onBack={() => navigation.navigate('GlobalSearch')}
      />

      <View style={[styles.headerWrap, {backgroundColor: theme.colors.background}]}>
        <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
          Retours & Quarantaine
        </Text>
        <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
          {returns.length} retour{returns.length !== 1 ? 's' : ''} enregistré{returns.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <View style={styles.filterRow}>
        <FilterMenuButton<'ALL' | StockReturnType>
          icon="filter-variant"
          accessibilityLabel="Filtrer les retours"
          value={filterType}
          options={[
            {label: 'Tous', value: 'ALL'},
            {label: 'Retours clients', value: 'CUSTOMER'},
            {label: 'Retours fournisseurs', value: 'SUPPLIER'},
          ]}
          onSelect={value => setFilterType(value as 'ALL' | StockReturnType)}
        />
      </View>
      {route.params?.focusReturnId ? (
        <Text style={{color: theme.colors.primary, marginHorizontal: spacing.md, marginBottom: spacing.sm, fontWeight: '700'}}>
          Résultat ciblé · {filtered[0]?.product.name || 'Retour sélectionné'}
        </Text>
      ) : null}

      {loading && returns.length === 0 ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={5} />
        </View>
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="keyboard-return"
          title="Aucun retour enregistré"
          description="Enregistrez un retour client ou fournisseur avec son état réel."
        />
      ) : (
        <FlatList
          key={route.params?.focusReturnId ? `search-${route.params.focusReturnId}` : 'returns'}
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} tintColor="#6fc6e0" colors={['#6fc6e0']} />
          }
          renderItem={({item}) => {
            const condColor = CONDITION_COLOR[item.condition] || '#94A3B8';
            const condLabel = CONDITION_LABEL[item.condition] || item.condition;
            const isCustomer = item.return_type === 'CUSTOMER';
            const dateStr = format(new Date(item.created_at), 'dd MMM HH:mm', {locale: fr});
            return (
              <GmailListItem
                avatar={{
                  icon: isCustomer ? 'account-arrow-left' : 'truck-remove-outline',
                  backgroundColor: `${condColor}20`,
                  color: condColor,
                }}
                title={item.product.name}
                timeOrMeta={`${item.quantity} u. · ${dateStr}`}
                subtitle={`${isCustomer ? 'Retour client' : 'Retour fournisseur'}${item.reference ? ` · ${item.reference}` : ''}`}
                snippet={item.reason || condLabel}
                badge={{
                  label: condLabel.toUpperCase(),
                  color: condColor,
                  backgroundColor: `${condColor}18`,
                }}
                onPress={() => {}}
              />
            );
          }}
        />
      )}

      <AppFAB onPress={() => setModalOpen(true)} />
      <FloatingBottomNav activeTab="StockMovements" onTabPress={handleTabPress} visible={chromeVisible} />

      <Portal>
        <Dialog visible={modalOpen} onDismiss={() => setModalOpen(false)} style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Title style={{color: theme.colors.onSurface}}>Nouveau retour</Dialog.Title>
          <Dialog.ScrollArea style={{maxHeight: 400}}>
            <ScrollView style={{paddingVertical: spacing.sm}}>
              {formError ? <HelperText type="error">{formError}</HelperText> : null}

              <Text style={[styles.fieldLabel, {color: theme.colors.onSurfaceVariant}]}>Type de retour</Text>
              <View style={styles.chipWrap}>
                <Chip
                  selected={returnType === 'CUSTOMER'}
                  onPress={() => {
                    setReturnType('CUSTOMER');
                    setCondition('RESTOCK');
                  }}>
                  Client
                </Chip>
                <Chip
                  selected={returnType === 'SUPPLIER'}
                  onPress={() => {
                    setReturnType('SUPPLIER');
                    setCondition('RETURN_TO_SUPPLIER');
                  }}>
                  Fournisseur
                </Chip>
              </View>

              <Text style={[styles.fieldLabel, {color: theme.colors.onSurfaceVariant}]}>État / Destination</Text>
              <View style={styles.chipWrap}>
                {availableConditions.map(c => (
                  <Chip key={c} selected={condition === c} onPress={() => setCondition(c)}>
                    {CONDITION_LABEL[c]}
                  </Chip>
                ))}
              </View>

              <Text style={[styles.fieldLabel, {color: theme.colors.onSurfaceVariant}]}>Produit</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: spacing.sm}}>
                <View style={{flexDirection: 'row', gap: 6}}>
                  {products.slice(0, 20).map(p => (
                    <Pressable
                      key={p.id}
                      onPress={() => setSelectedProductId(p.id)}
                      style={[
                        styles.prodChip,
                        {
                          borderColor: selectedProductId === p.id ? '#6fc6e0' : theme.colors.outline,
                          backgroundColor:
                            selectedProductId === p.id ? 'rgba(0,229,153,0.12)' : 'transparent',
                        },
                      ]}>
                      <Text style={{fontSize: 12, color: theme.colors.onSurface}}>{p.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <TextInput
                mode="outlined"
                label="Quantité"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                style={{marginBottom: spacing.sm}}
              />
              <TextInput
                mode="outlined"
                label="Référence document (BL / Commande)"
                value={reference}
                onChangeText={setReference}
                style={{marginBottom: spacing.sm}}
              />
              <TextInput
                mode="outlined"
                label="Motif du retour"
                value={reason}
                onChangeText={setReason}
              />
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setModalOpen(false)}>Annuler</Button>
            <Button mode="contained" loading={submitting} disabled={submitting} onPress={handleCreate}>
              Enregistrer
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  headerWrap: {paddingHorizontal: spacing.md, marginBottom: spacing.sm},
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {opacity: 0.6, fontSize: 12, marginTop: 2},
  filterRow: {flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.md, marginBottom: spacing.sm},
  list: {paddingBottom: 120},
  fieldLabel: {fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 6},
  chipWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm},
  prodChip: {paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1},
});
