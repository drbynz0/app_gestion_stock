import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput,
  Menu,
  HelperText,
  SegmentedButtons,
  Icon,
  useTheme,
  Surface,
} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {InternalOrdersStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {internalOrderService, InternalOrderInput} from '@api/services/internalOrderService';
import {customerService} from '@api/services/customerService';
import {productService} from '@api/services/productService';
import {Customer, Product, OrderItem} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {generateOrderNumber} from '@utils/orderNumber';
import {spacing, radii, shadows} from '@theme/theme';
import {formatMoney} from '@utils/currency';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';

type Nav = NativeStackNavigationProp<InternalOrdersStackParamList, 'InternalOrderForm'>;
type Rt = RouteProp<InternalOrdersStackParamList, 'InternalOrderForm'>;

export function InternalOrderFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const isEdit = !!params?.orderId;

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customerMenuOpen, setCustomerMenuOpen] = useState(false);
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [orderType, setOrderType] = useState<'inStore' | 'online'>('inStore');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [custs, prods] = await Promise.all([customerService.list(), productService.list()]);
        setCustomers(custs);
        setProducts(prods);
        if (isEdit && params.orderId) {
          const order = await internalOrderService.get(params.orderId);
          setCustomerId(order.client_id);
          setOrderType(order.type);
          setItems(order.items);
          setDescription(order.description ?? '');
        } else if (custs.length > 0) {
          // Présélectionne automatiquement le Client Particulier pour les ventes rapides
          const defaultCust = custs.find(c => c.name.toLowerCase().includes('particulier') || c.name.toLowerCase().includes('comptoir')) || custs[0];
          if (defaultCust) {
            setCustomerId(defaultCust.id);
          }
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params?.orderId]);

  const addProductToOrder = (product: Product) => {
    setItems(prev => {
      const existing = prev.find(i => i.product === product.id);
      if (existing) {
        return prev.map(i => (i.product === product.id ? {...i, quantity: i.quantity + 1} : i));
      }
      return [
        ...prev,
        {
          product: product.id,
          product_ref: product.code,
          product_name: product.name,
          product_image: product.images?.[0]?.image ?? null,
          quantity: 1,
          price: product.on_promo && product.promo_price ? product.promo_price : product.price,
        },
      ];
    });
    setProductMenuOpen(false);
  };

  const handleBarcodeScanned = (scannedCode: string) => {
    const matched = products.find(
      p => p.code.toLowerCase() === scannedCode.toLowerCase().trim(),
    );
    if (matched) {
      addProductToOrder(matched);
    } else {
      setError(`Aucun article trouvé avec le code barres : ${scannedCode}`);
    }
  };

  const updateQuantity = (index: number, delta: number) => {
    setItems(prev =>
      prev
        .map((it, i) => (i === index ? {...it, quantity: Math.max(1, it.quantity + delta)} : it))
        .filter(it => it.quantity > 0),
    );
  };

  const removeItem = (index: number) => setItems(prev => prev.filter((_, i) => i !== index));

  const total = items.reduce((sum, it) => sum + Number(it.price) * it.quantity, 0);
  const totalItemsCount = items.reduce((sum, it) => sum + it.quantity, 0);

  const handleSubmit = async () => {
    let targetCustomerId = customerId;
    if (!targetCustomerId) {
      const defaultCust = customers.find(c => c.name.toLowerCase().includes('particulier') || c.name.toLowerCase().includes('comptoir')) || customers[0];
      if (defaultCust) {
        targetCustomerId = defaultCust.id;
        setCustomerId(defaultCust.id);
      } else {
        setError('Veuillez sélectionner un client.');
        return;
      }
    }
    if (items.length === 0) {
      setError('Veuillez ajouter au moins un article dans la commande.');
      return;
    }
    const customer = customers.find(c => c.id === targetCustomerId);
    setError(null);
    setSubmitting(true);
    try {
      if (isEdit && params.orderId) {
        await internalOrderService.update(params.orderId, {
          client_id: targetCustomerId,
          client_name: customer?.name ?? 'Client Particulier',
          type: orderType,
          description,
          items,
          total_price: total,
        });
      } else {
        const payload: InternalOrderInput = {
          order_num: generateOrderNumber('CMD'),
          client_id: targetCustomerId,
          client_name: customer?.name ?? 'Client Particulier',
          type: orderType,
          payment_method: 'cash',
          status: 'pending',
          total_price: total,
          total_paid: 0,
          remaining_price: total,
          description,
          items,
        };
        await internalOrderService.create(payload);
      }
      notifySuccess(isEdit ? 'Commande client modifiée avec succès !' : 'Commande client créée avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement de la commande..." />;

  const selectedCustomer = customers.find(c => c.id === customerId);

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top Bar */}
      <View
        style={[
          styles.topNav,
          {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline},
        ]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({pressed}) => [
            styles.navCircleBtn,
            {borderColor: theme.colors.outline},
            pressed && {opacity: 0.7},
          ]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>
        <Text style={[styles.navTitle, {color: theme.colors.onSurface}]}>
          {isEdit ? 'Modifier la Commande' : 'Nouvelle Vente Client'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Card 1 : Client & Canal de Vente */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="account-outline" size={18} color="#6fc6e0" />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Client & Canal
            </Text>
          </View>

          <Menu
            visible={customerMenuOpen}
            onDismiss={() => setCustomerMenuOpen(false)}
            contentStyle={[styles.menuContent, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
            anchor={
              <Pressable
                onPress={() => setCustomerMenuOpen(true)}
                style={[
                  styles.selectBtn,
                  {borderColor: theme.colors.outline},
                ]}>
                <View style={{flex: 1}}>
                  <Text style={[styles.selectLabel, {color: theme.colors.onSurfaceVariant}]}>
                    Client destinataire
                  </Text>
                  <Text style={[styles.selectValue, {color: theme.colors.onSurface}]}>
                    {selectedCustomer ? selectedCustomer.name : 'Sélectionner un client...'}
                  </Text>
                </View>
                <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            }>
            {customers.map(c => (
              <Menu.Item
                key={c.id}
                title={c.name}
                titleStyle={{
                  color: c.id === customerId ? '#6fc6e0' : theme.colors.onSurface,
                  fontWeight: c.id === customerId ? '800' : '500',
                }}
                onPress={() => {
                  setCustomerId(c.id);
                  setCustomerMenuOpen(false);
                }}
              />
            ))}
          </Menu>

          <View style={{marginTop: spacing.md}}>
            <Text style={[styles.selectLabel, {color: theme.colors.onSurfaceVariant, marginBottom: 6}]}>
              Mode de distribution
            </Text>
            <SegmentedButtons
              value={orderType}
              onValueChange={v => setOrderType(v as 'inStore' | 'online')}
              buttons={[
                {value: 'inStore', label: 'En boutique / Comptoir', icon: 'store'},
                {value: 'online', label: 'Commande en ligne', icon: 'web'},
              ]}
            />
          </View>
        </View>

        {/* Card 2 : Articles du Panier */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={[styles.cardHeader, {justifyContent: 'space-between'}]}>
            <View style={styles.headerLeft}>
              <Icon source="cart-outline" size={18} color="#00D2FF" />
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Articles commandés ({totalItemsCount})
              </Text>
            </View>

            <View style={styles.headerRight}>
              {/* Scan Barcode Button */}
              <Pressable
                onPress={() => setScannerOpen(true)}
                style={({pressed}) => [styles.actionSmallBtn, pressed && {opacity: 0.8}]}>
                <Icon source="barcode-scan" size={16} color="#6fc6e0" />
                <Text style={styles.actionSmallBtnText}>Scanner</Text>
              </Pressable>

              {/* Add Product Dropdown */}
              <Menu
                visible={productMenuOpen}
                onDismiss={() => setProductMenuOpen(false)}
                contentStyle={[styles.menuContent, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
                anchor={
                  <Pressable
                    onPress={() => setProductMenuOpen(true)}
                    style={({pressed}) => [styles.actionSmallBtn, {backgroundColor: 'rgba(0, 210, 255, 0.12)'}, pressed && {opacity: 0.8}]}>
                    <Icon source="plus" size={16} color="#00D2FF" />
                    <Text style={[styles.actionSmallBtnText, {color: '#00D2FF'}]}>Ajouter</Text>
                  </Pressable>
                }>
                {products.map(p => (
                  <Menu.Item
                    key={p.id}
                    title={`${p.name} · ${formatMoney(p.price)}`}
                    onPress={() => addProductToOrder(p)}
                  />
                ))}
              </Menu>
            </View>
          </View>

          {items.length === 0 ? (
            <View style={styles.emptyCartBox}>
              <Icon source="cart-plus" size={32} color={theme.colors.onSurfaceVariant} />
              <Text style={[styles.emptyCartTitle, {color: theme.colors.onSurface}]}>
                Panier vide
              </Text>
              <Text style={[styles.emptyCartSub, {color: theme.colors.onSurfaceVariant}]}>
                Ajoutez des articles du catalogue ou scannez leur code-barres.
              </Text>
            </View>
          ) : (
            <View style={styles.itemsListWrapper}>
              {items.map((item, idx) => {
                const lineTotal = (Number(item.price) * item.quantity).toFixed(2);
                return (
                  <Surface
                    key={idx}
                    style={[styles.itemCard, {backgroundColor: theme.colors.background, borderColor: theme.colors.outline}]}
                    elevation={0}>
                    <View style={styles.itemRowTop}>
                      {item.product_image ? (
                        <Image source={{uri: item.product_image}} style={styles.itemThumb} resizeMode="cover" />
                      ) : (
                        <View style={[styles.itemThumbPlaceholder, {backgroundColor: '#6fc6e01a'}]}>
                          <Icon source="package-variant" size={20} color="#6fc6e0" />
                        </View>
                      )}

                      <View style={{flex: 1}}>
                        <Text style={[styles.itemName, {color: theme.colors.onSurface}]} numberOfLines={1}>
                          {item.product_name}
                        </Text>
                        <Text style={[styles.itemSub, {color: theme.colors.onSurfaceVariant}]}>
                          {item.product_ref ? `Réf: ${item.product_ref} · ` : ''}{formatMoney(item.price)} / un.
                        </Text>
                      </View>

                      {/* Stepper */}
                      <View style={styles.stepperWrap}>
                        <Pressable
                          onPress={() => updateQuantity(idx, -1)}
                          style={({pressed}) => [styles.stepBtn, pressed && {opacity: 0.6}]}>
                          <Icon source="minus" size={14} color={theme.colors.onSurface} />
                        </Pressable>
                        <Text style={[styles.stepQty, {color: theme.colors.onSurface}]}>
                          {item.quantity}
                        </Text>
                        <Pressable
                          onPress={() => updateQuantity(idx, 1)}
                          style={({pressed}) => [styles.stepBtn, pressed && {opacity: 0.6}]}>
                          <Icon source="plus" size={14} color={theme.colors.onSurface} />
                        </Pressable>
                      </View>

                      {/* Line Total */}
                      <Text style={[styles.itemLineTotal, {color: '#6fc6e0'}]}>
                        {formatMoney(lineTotal)}
                      </Text>

                      {/* Remove */}
                      <Pressable onPress={() => removeItem(idx)} style={{padding: 4}}>
                        <Icon source="trash-can-outline" size={16} color="#FF4757" />
                      </Pressable>
                    </View>
                  </Surface>
                );
              })}
            </View>
          )}
        </View>

        {/* Card 3 : Récapitulatif & Remarques */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="receipt" size={18} color="#A55EEA" />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Montant & Observations
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryKey, {color: theme.colors.onSurfaceVariant}]}>Articles total</Text>
            <Text style={[styles.summaryVal, {color: theme.colors.onSurface}]}>{totalItemsCount} unités</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryKey, {color: theme.colors.onSurfaceVariant}]}>Sous-total</Text>
            <Text style={[styles.summaryVal, {color: theme.colors.onSurface}]}>{formatMoney(total)}</Text>
          </View>

          <View style={[styles.divider, {backgroundColor: theme.colors.outline}]} />

          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, {color: theme.colors.onSurface}]}>Total à payer :</Text>
            <Text style={styles.totalAmount}>{formatMoney(total)}</Text>
          </View>

          <TextInput
            mode="outlined"
            label="Instructions de livraison / Note interne"
            placeholder="Ex: Livraison au magasin principal, client fidèle..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={2}
            style={{marginTop: spacing.md}}
          />
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Icon source="alert-circle-outline" size={18} color="#FF4757" />
            <HelperText type="error" style={styles.errorText}>
              {error}
            </HelperText>
          </View>
        ) : null}

        {/* Submit */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({pressed}) => [
            styles.submitBtn,
            pressed && {opacity: 0.85, transform: [{scale: 0.99}]},
            submitting && {opacity: 0.6},
          ]}>
          <Text style={styles.submitBtnText}>
            {submitting
              ? 'Validation en cours...'
              : isEdit
              ? 'Enregistrer les modifications'
              : `Valider la commande · ${formatMoney(total)}`}
          </Text>
          <Icon source="check" size={20} color="#051A11" />
        </Pressable>
      </ScrollView>

      {/* Modal Barcode Scanner */}
      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScanned}
        title="Scanner Code Produit"
        subtitle="Visez le code-barres de l'article pour l'ajouter directement"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create<any>({
  container: {flex: 1},
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  navTitle: {
    fontWeight: '800',
    fontSize: 16,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },
  card: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontWeight: '800',
    fontSize: 14,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  selectLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  selectValue: {
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2,
  },
  menuContent: {
    borderWidth: 1,
    borderRadius: radii.md,
  },
  actionSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#6fc6e01f',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  actionSmallBtnText: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 12,
  },
  emptyCartBox: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  emptyCartTitle: {
    fontWeight: '800',
    fontSize: 14,
  },
  emptyCartSub: {
    fontSize: 12,
    textAlign: 'center',
  },
  itemCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
  },
  itemThumb: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
  },
  itemThumbPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    fontWeight: '800',
    fontSize: 13,
  },
  itemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: radii.pill,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  stepBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQty: {
    fontWeight: '800',
    fontSize: 13,
    minWidth: 16,
    textAlign: 'center',
  },
  itemLineTotal: {
    fontWeight: '900',
    fontSize: 13,
    minWidth: 65,
    textAlign: 'right',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryKey: {
    fontSize: 13,
  },
  summaryVal: {
    fontWeight: '700',
    fontSize: 13,
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  totalLabel: {
    fontWeight: '900',
    fontSize: 16,
  },
  totalAmount: {
    fontWeight: '900',
    fontSize: 22,
    color: '#6fc6e0',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 12,
  },
  submitBtn: {
    height: 52,
    borderRadius: radii.md,
    backgroundColor: '#6fc6e0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
    ...shadows.glowGreen,
  },
  submitBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 15,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  itemsListWrapper: {
    gap: 8,
    marginTop: 4,
  },
  itemRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
