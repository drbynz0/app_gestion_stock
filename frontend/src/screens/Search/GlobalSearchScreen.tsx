import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, FlatList, Pressable, StyleSheet, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CommonActions} from '@react-navigation/native';
import {Icon, Searchbar, Surface, Text, useTheme} from 'react-native-paper';
import {DrawerParamList} from '@app-types/navigation';
import {Category, Customer, DeliveryNote, Discount, ExternalOrder, FactureClient, FactureFournisseur, Historical, InternalOrder, InventorySession, Product, StockMovement, StockReturn, Supplier, User} from '@app-types/models';
import {customerService} from '@api/services/customerService';
import {externalOrderService} from '@api/services/externalOrderService';
import {internalOrderService} from '@api/services/internalOrderService';
import {categoryService, productService} from '@api/services/productService';
import {supplierService} from '@api/services/supplierService';
import {stockService} from '@api/services/stockService';
import {discountService} from '@api/services/discountService';
import {deliveryNoteService} from '@api/services/deliveryNoteService';
import {factureClientService, factureFournisseurService} from '@api/services/factureService';
import {sellerService} from '@api/services/sellerService';
import {historicalService} from '@api/services/historicalService';
import {ModernHeader} from '@components/ModernHeader';
import {SkeletonList} from '@components/SkeletonLoader';
import {radii, spacing} from '@theme/theme';
import {useReducedMotion} from '@hooks/useReducedMotion';
import {usePermissions} from '@hooks/usePermissions';
import Toast from 'react-native-toast-message';

type Destination = 'Products' | 'Customers' | 'Suppliers' | 'InternalOrders' | 'ExternalOrders' | 'StockMovements' | 'Inventories' | 'StockReturns' | 'Discounts' | 'DeliveryNotes' | 'Invoices' | 'Sellers' | 'Historical';
type SearchResult = {id: string; title: string; subtitle: string; icon: string; destination: Destination; params?: Record<string, unknown>; opensDetail?: boolean};
const HISTORY_KEY = '@global_search_recent_v1';

export function GlobalSearchScreen({navigation}: {navigation: DrawerNavigationProp<DrawerParamList, 'GlobalSearch'>}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const {isAdmin, can, canViewFactures} = usePermissions();
  const canSearchClients = isAdmin || can('add_client');
  const canSearchSuppliers = isAdmin || can('add_supplier');
  const canSearchOrders = isAdmin || can('add_order');
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sales, setSales] = useState<InternalOrder[]>([]);
  const [purchases, setPurchases] = useState<ExternalOrder[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [returns, setReturns] = useState<StockReturn[]>([]);
  const [inventories, setInventories] = useState<InventorySession[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([]);
  const [clientInvoices, setClientInvoices] = useState<FactureClient[]>([]);
  const [supplierInvoices, setSupplierInvoices] = useState<FactureFournisseur[]>([]);
  const [sellers, setSellers] = useState<User[]>([]);
  const [history, setHistory] = useState<Historical[]>([]);
  const entrance = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    AsyncStorage.getItem(HISTORY_KEY).then(value => {
      if (value) setRecent(JSON.parse(value));
    }).catch(() => undefined);
    if (reduceMotion) {
      entrance.setValue(1);
      return;
    }
    const animation = Animated.timing(entrance, {toValue: 1, duration: 260, useNativeDriver: true});
    animation.start();
    return () => animation.stop();
  }, [entrance, reduceMotion]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [productRows, categoryRows, customerRows, supplierRows, saleRows, purchaseRows, movementRows, returnRows, inventoryRows, discountRows, deliveryRows, clientInvoiceRows, supplierInvoiceRows, sellerRows, historyRows] = await Promise.all([
      productService.list().catch(() => []),
      categoryService.list().catch(() => []),
      canSearchClients ? customerService.list().catch(() => []) : Promise.resolve([]),
      canSearchSuppliers ? supplierService.list().catch(() => []) : Promise.resolve([]),
      canSearchOrders ? internalOrderService.list().catch(() => []) : Promise.resolve([]),
      canSearchOrders ? externalOrderService.list().catch(() => []) : Promise.resolve([]),
      stockService.listMovements().catch(() => []),
      stockService.listReturns().catch(() => []),
      stockService.listInventories().catch(() => []),
      discountService.list().catch(() => []),
      deliveryNoteService.list().catch(() => []),
      canViewFactures ? factureClientService.list().catch(() => []) : Promise.resolve([]),
      canViewFactures ? factureFournisseurService.list().catch(() => []) : Promise.resolve([]),
      isAdmin ? sellerService.list().catch(() => []) : Promise.resolve([]),
      historicalService.list().catch(() => []),
    ]);
    setProducts(productRows);
    setCategories(categoryRows);
    setCustomers(customerRows);
    setSuppliers(supplierRows);
    setSales(saleRows);
    setPurchases(purchaseRows);
    setMovements(movementRows);
    setReturns(returnRows);
    setInventories(inventoryRows);
    setDiscounts(discountRows);
    setDeliveryNotes(deliveryRows);
    setClientInvoices(clientInvoiceRows);
    setSupplierInvoices(supplierInvoiceRows);
    setSellers(sellerRows);
    setHistory(historyRows);
    setLoading(false);
  }, [canSearchClients, canSearchOrders, canSearchSuppliers, canViewFactures, isAdmin]);

  useEffect(() => { loadData(); }, [loadData]);

  const remember = useCallback(async (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    const updated = [clean, ...recent.filter(item => item.toLocaleLowerCase() !== clean.toLocaleLowerCase())].slice(0, 8);
    setRecent(updated);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated)).catch(() => undefined);
  }, [recent]);

  const results = useMemo<SearchResult[]>(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return [];
    const matches = (values: Array<string | number | null | undefined>) => values.some(value => String(value ?? '').toLocaleLowerCase().includes(term));
    const rows: SearchResult[] = [];
    products.forEach(item => {
      if (matches([item.name, item.code, item.marque, item.category?.name, item.description])) rows.push({id: `product-${item.id}`, title: item.name, subtitle: `${item.code} · ${item.category?.name || 'Produit'}`, icon: 'package-variant-closed', destination: 'Products', params: {screen: 'ProductDetail', params: {productId: item.id, returnToSearch: true}}, opensDetail: true});
    });
    categories.forEach(item => {
      if (matches([item.name, item.description])) rows.push({id: `category-${item.id}`, title: item.name, subtitle: 'Catégorie', icon: 'shape-outline', destination: 'Products', params: {screen: 'CategoryList', params: {searchQuery: item.name, focusId: item.id, fromSearch: true}}});
    });
    customers.forEach(item => {
      if (matches([item.name, item.email, item.phone_number, item.ice])) rows.push({id: `customer-${item.id}`, title: item.name, subtitle: item.phone_number || item.email || 'Client', icon: 'account-outline', destination: 'Customers', params: {screen: 'CustomerList', params: {searchQuery: item.name, focusId: item.id, fromSearch: true}}});
    });
    suppliers.forEach(item => {
      if (matches([item.name_ent, item.name_respo, item.email, item.phone, item.ice])) rows.push({id: `supplier-${item.id}`, title: item.name_ent || item.name_respo, subtitle: item.phone || item.email || 'Fournisseur', icon: 'truck-outline', destination: 'Suppliers', params: {screen: 'SupplierList', params: {searchQuery: item.name_ent || item.name_respo, focusId: item.id, fromSearch: true}}});
    });
    sales.forEach(item => {
      if (matches([item.order_num, item.client_name, item.status])) rows.push({id: `sale-${item.id}`, title: item.order_num, subtitle: `${item.client_name} · Commande client`, icon: 'receipt-text-outline', destination: 'InternalOrders', params: {screen: 'InternalOrderDetail', params: {orderId: item.id, returnToSearch: true}}, opensDetail: true});
    });
    purchases.forEach(item => {
      if (matches([item.order_num, item.supplier_name, item.status])) rows.push({id: `purchase-${item.id}`, title: item.order_num, subtitle: `${item.supplier_name} · Commande fournisseur`, icon: 'file-document-outline', destination: 'ExternalOrders', params: {screen: 'ExternalOrderDetail', params: {orderId: item.id, returnToSearch: true}}, opensDetail: true});
    });
    movements.forEach(item => {
      if (matches([item.product?.name, item.product?.code, item.reference, item.reason, item.movement_type])) rows.push({id: `movement-${item.id}`, title: item.product?.name || 'Mouvement de stock', subtitle: `${item.movement_type} · ${item.quantity} unité(s)`, icon: 'swap-horizontal', destination: 'StockMovements', params: {searchQuery: item.product?.name || item.reference, focusId: item.id, fromSearch: true}});
    });
    returns.forEach(item => {
      if (matches([item.product?.name, item.product?.code, item.reference, item.reason, item.return_type])) rows.push({id: `return-${item.id}`, title: item.product?.name || item.reference || 'Retour de stock', subtitle: `${item.return_type} · ${item.quantity} unité(s)`, icon: 'keyboard-return', destination: 'StockReturns', params: {focusReturnId: item.id, fromSearch: true}});
    });
    inventories.forEach(item => {
      if (matches([item.name, item.status, item.warehouse?.name])) rows.push({id: `inventory-${item.id}`, title: item.name, subtitle: `Inventaire · ${item.status}`, icon: 'clipboard-check-outline', destination: 'Inventories', params: {focusInventoryId: item.id, fromSearch: true}, opensDetail: true});
    });
    discounts.forEach(item => {
      if (matches([item.title, item.product_name, item.description])) rows.push({id: `discount-${item.id}`, title: item.title, subtitle: `${item.product_name} · Promotion`, icon: 'tag-outline', destination: 'Discounts', params: {screen: 'DiscountList', params: {searchQuery: item.title, focusId: item.id, fromSearch: true}}});
    });
    deliveryNotes.forEach(item => {
      if (matches([item.note_number, item.client_name, item.order_num, item.comments])) rows.push({id: `delivery-${item.id}`, title: item.note_number, subtitle: `${item.client_name} · Bon de livraison`, icon: 'truck-check-outline', destination: 'DeliveryNotes', params: {screen: 'DeliveryNoteDetail', params: {noteId: item.id, returnToSearch: true}}, opensDetail: true});
    });
    [...clientInvoices.map(item => ({...item, type: 'client' as const})), ...supplierInvoices.map(item => ({...item, type: 'supplier' as const}))].forEach(item => {
      const partnerName = 'client_name' in item ? item.client_name : item.supplier_name;
      if (matches([item.ref, item.order_num, partnerName, item.description])) rows.push({id: `invoice-${item.type}-${item.id}`, title: item.ref, subtitle: `${partnerName} · Facture`, icon: 'receipt-outline', destination: 'Invoices', params: {screen: 'InvoiceDetail', params: {invoiceId: item.id, invoiceType: item.type === 'client' ? 'client' : 'fournisseur', returnToSearch: true}}, opensDetail: true});
    });
    sellers.forEach(item => {
      if (matches([item.first_name, item.last_name, item.username, item.email])) rows.push({id: `seller-${item.id}`, title: `${item.first_name} ${item.last_name}`.trim() || item.username, subtitle: item.email || 'Équipe', icon: 'account-tie-outline', destination: 'Sellers', params: {screen: 'SellerDetail', params: {sellerId: item.id, returnToSearch: true}}, opensDetail: true});
    });
    history.forEach(item => {
      if (matches([item.description, item.icon])) rows.push({id: `history-${item.id}`, title: item.description, subtitle: 'Historique', icon: item.icon || 'history', destination: 'Historical', params: {searchQuery: item.description, fromSearch: true}});
    });
    return rows.slice(0, 60);
  }, [categories, clientInvoices, customers, deliveryNotes, discounts, history, inventories, movements, products, purchases, query, returns, sales, sellers, supplierInvoices, suppliers]);

  const goToResult = (result: SearchResult) => {
    void remember(query);
    navigation.dispatch(CommonActions.navigate({name: result.destination, params: result.params}));
    if (!result.opensDetail) {
      Toast.show({type: 'info', text1: 'Élément repéré', text2: `${result.title} est affiché dans sa liste.`});
    }
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader showBack title="Recherche" onBack={() => navigation.goBack()} />
      <Animated.View style={[styles.content, {opacity: entrance, transform: [{translateY: entrance.interpolate({inputRange: [0, 1], outputRange: [12, 0]})}]}]}>
        <Searchbar
          autoFocus
          placeholder="Produits, clients, commandes…"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => remember(query)}
          returnKeyType="search"
          style={[styles.searchbar, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
          inputStyle={{color: theme.colors.onSurface, fontSize: 15}}
          iconColor={theme.colors.primary}
          accessibilityLabel="Rechercher dans toutes les données"
        />

        {query.trim() ? (
          <FlatList
            data={results}
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.resultList}
            ListHeaderComponent={<Text variant="labelLarge" style={{color: theme.colors.onSurfaceVariant, marginBottom: spacing.xs}}>{loading ? 'Recherche des données…' : `${results.length} résultat${results.length > 1 ? 's' : ''}`}</Text>}
            ListEmptyComponent={loading
              ? <SkeletonList count={4} />
              : <Text style={{color: theme.colors.onSurfaceVariant, paddingVertical: spacing.lg}}>Aucun résultat pour « {query.trim()} ».</Text>}
            renderItem={({item}) => (
              <Pressable onPress={() => goToResult(item)} accessibilityRole="button">
                <Surface style={[styles.result, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
                  <View style={[styles.resultIcon, {backgroundColor: theme.colors.surfaceVariant}]}><Icon source={item.icon} size={20} color={theme.colors.primary} /></View>
                  <View style={styles.resultCopy}>
                    <Text variant="titleSmall" numberOfLines={1} style={{color: theme.colors.onSurface, fontWeight: '700'}}>{item.title}</Text>
                    <Text variant="bodySmall" numberOfLines={1} style={{color: theme.colors.onSurfaceVariant}}>{item.subtitle}</Text>
                  </View>
                  <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                </Surface>
              </Pressable>
            )}
          />
        ) : (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeading}>
              <Text variant="titleSmall" style={{color: theme.colors.onSurface, fontWeight: '800'}}>Recherches récentes</Text>
              {!!recent.length && <Pressable onPress={() => {setRecent([]); void AsyncStorage.removeItem(HISTORY_KEY);}}><Text variant="labelMedium" style={{color: theme.colors.primary}}>Effacer</Text></Pressable>}
            </View>
            {recent.length ? recent.map(item => (
              <Pressable key={item} onPress={() => setQuery(item)} style={styles.recentItem}>
                <Icon source="history" size={19} color={theme.colors.onSurfaceVariant} />
                <Text numberOfLines={1} style={[styles.recentText, {color: theme.colors.onSurfaceVariant}]}>{item}</Text>
                <Icon source="arrow-top-left" size={17} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            )) : <Text variant="bodyMedium" style={{color: theme.colors.onSurfaceVariant, paddingTop: spacing.sm}}>Vos dernières recherches apparaîtront ici.</Text>}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  content: {flex: 1, padding: spacing.md, gap: spacing.md},
  searchbar: {borderWidth: 1, borderRadius: radii.lg, elevation: 0, minHeight: 52},
  resultList: {gap: spacing.sm, paddingBottom: 24},
  result: {minHeight: 66, borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  resultIcon: {width: 38, height: 38, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center'},
  resultCopy: {flex: 1, gap: 2},
  recentSection: {gap: spacing.xs},
  sectionHeading: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs},
  recentItem: {minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#77777730'},
  recentText: {flex: 1},
});
