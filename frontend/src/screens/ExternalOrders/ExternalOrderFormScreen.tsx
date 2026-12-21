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
  Icon,
  useTheme,
  Surface,
} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ExternalOrdersStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {externalOrderService, ExternalOrderInput} from '@api/services/externalOrderService';
import {supplierService} from '@api/services/supplierService';
import {productService} from '@api/services/productService';
import {Supplier, Product, OrderItem, PaymentMethod} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {generateOrderNumber} from '@utils/orderNumber';
import {spacing, radii, shadows} from '@theme/theme';
import {formatMoney, getCurrencyUnit} from '@utils/currency';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';

type Nav = NativeStackNavigationProp<ExternalOrdersStackParamList, 'ExternalOrderForm'>;
type Rt = RouteProp<ExternalOrdersStackParamList, 'ExternalOrderForm'>;

export function ExternalOrderFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const isEdit = !!params?.orderId;

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [supplierMenuOpen, setSupplierMenuOpen] = useState(false);
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('virement');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [sups, prods] = await Promise.all([supplierService.list(), productService.list()]);
        setSuppliers(sups);
        setProducts(prods);
        if (isEdit && params.orderId) {
          const order = await externalOrderService.get(params.orderId);
          setSupplierId(order.supplier_id);
          setItems(order.items);
          setDescription(order.description ?? '');
          if (order.payment_method) {
            setPaymentMethod(order.payment_method as any);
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
          price: String(product.price),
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
      setError(`Produit introuvable pour le code scanné : ${scannedCode}`);
    }
  };

  const updateQuantity = (index: number, delta: number) => {
    setItems(prev =>
      prev
        .map((it, i) => (i === index ? {...it, quantity: it.quantity + delta} : it))
        .filter(it => it.quantity > 0),
    );
  };

  const updatePrice = (index: number, newPriceStr: string) => {
    setItems(prev =>
      prev.map((it, i) => (i === index ? {...it, price: newPriceStr} : it)),
    );
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const totalHT = items.reduce((sum, it) => sum + Number(it.price) * it.quantity, 0);
  const selectedSupplier = suppliers.find(s => s.id === supplierId);

  const handleSubmit = async () => {
    if (!supplierId) {
      setError('Veuillez sélectionner un fournisseur.');
      return;
    }
    if (items.length === 0) {
      setError('Ajoutez au moins un article à la commande d\'approvisionnement.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      if (isEdit && params.orderId) {
        await externalOrderService.update(params.orderId, {
          supplier_id: supplierId,
          supplier_name: selectedSupplier?.name_ent ?? '',
          description,
          items,
          total_price: totalHT,
          payment_method: paymentMethod,
        });
      } else {
        const payload: ExternalOrderInput = {
          order_num: generateOrderNumber('ACH'),
          supplier_id: supplierId,
          supplier_name: selectedSupplier?.name_ent ?? '',
          payment_method: paymentMethod,
          status: 'pending',
          total_price: totalHT,
          total_paid: 0,
          remaining_price: totalHT,
          description,
          items,
        };
        await externalOrderService.create(payload);
      }
      notifySuccess(isEdit ? 'Commande fournisseur modifiée avec succès !' : 'Commande fournisseur créée avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement du formulaire d'achat..." />;

  const isDark = theme.dark;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, {backgroundColor: theme.colors.background}]}>
      {/* Top Bar */}
      <View style={[styles.topBar, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({pressed}) => [styles.backBtn, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>
        <View style={styles.topBarTitles}>
          <Text variant="titleMedium" style={[styles.screenTitle, {color: theme.colors.onSurface}]}>
            {isEdit ? 'Modifier Commande Fournisseur' : 'Nouvel Approvisionnement'}
          </Text>
          <Text style={[styles.screenSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            {isEdit ? `Réf: #${params.orderId}` : 'Bon d’achat & approvisionnement stock'}
          </Text>
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({pressed}) => [
            styles.saveHeaderBtn,
            submitting && {opacity: 0.5},
            pressed && {opacity: 0.8},
          ]}>
          <Icon source="check" size={18} color="#051A11" />
          <Text style={styles.saveHeaderBtnText}>
            {submitting ? '...' : isEdit ? 'Enregistrer' : 'Valider'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {error && (
          <Surface style={styles.errorBanner} elevation={0}>
            <Icon source="alert-circle-outline" size={18} color="#FF4757" />
            <Text style={styles.errorText}>{error}</Text>
          </Surface>
        )}

        {/* Section Fournisseur */}
        <Surface
          style={[
            styles.cardSection,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
          ]}
          elevation={0}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderIconWrap}>
              <Icon source="truck-outline" size={18} color="#6fc6e0" />
            </View>
            <Text style={[styles.sectionHeading, {color: theme.colors.onSurface}]}>
              Fournisseur Partenaire
            </Text>
          </View>

          <Menu
            visible={supplierMenuOpen}
            onDismiss={() => setSupplierMenuOpen(false)}
            anchor={
              <Pressable
                onPress={() => setSupplierMenuOpen(true)}
                style={({pressed}) => [
                  styles.selectorButton,
                  {
                    backgroundColor: isDark ? '#111722' : '#F1F5F9',
                    borderColor: supplierId ? '#6fc6e0' : (theme.colors.outlineVariant || 'rgba(255,255,255,0.12)'),
                  },
                  pressed && {opacity: 0.8},
                ]}>
                <View style={styles.selectorContent}>
                  <Text style={[styles.selectorLabel, {color: theme.colors.onSurfaceVariant}]}>
                    Fournisseur sélectionné
                  </Text>
                  <Text
                    style={[
                      styles.selectorValue,
                      {color: supplierId ? theme.colors.onSurface : theme.colors.onSurfaceVariant},
                    ]}>
                    {selectedSupplier
                      ? selectedSupplier.name_ent
                      : 'Sélectionner un fournisseur...'}
                  </Text>
                  {selectedSupplier?.phone ? (
                    <Text style={styles.supplierSubinfo}>
                      Tél: {selectedSupplier.phone} {selectedSupplier.address ? `• ${selectedSupplier.address}` : ''}
                    </Text>
                  ) : null}
                </View>
                <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            }>
            <ScrollView style={{maxHeight: 280}}>
              {suppliers.map(s => (
                <Menu.Item
                  key={s.id}
                  title={s.name_ent}
                  leadingIcon="truck-outline"
                  onPress={() => {
                    setSupplierId(s.id);
                    setSupplierMenuOpen(false);
                  }}
                />
              ))}
            </ScrollView>
          </Menu>
        </Surface>

        {/* Section Articles commandés */}
        <Surface
          style={[
            styles.cardSection,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
          ]}
          elevation={0}>
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionHeaderIconWrap, {backgroundColor: 'rgba(0, 210, 255, 0.1)'}]}>
                <Icon source="package-variant-closed" size={18} color="#00D2FF" />
              </View>
              <Text style={[styles.sectionHeading, {color: theme.colors.onSurface}]}>
                Articles à réceptionner ({items.length})
              </Text>
            </View>

            <Pressable
              onPress={() => setScannerOpen(true)}
              style={({pressed}) => [styles.scanQuickBtn, pressed && {opacity: 0.8}]}>
              <Icon source="barcode-scan" size={16} color="#00D2FF" />
              <Text style={styles.scanQuickBtnText}>Scan</Text>
            </Pressable>
          </View>

          {/* Bouton Ajouter un Produit */}
          <Menu
            visible={productMenuOpen}
            onDismiss={() => setProductMenuOpen(false)}
            anchor={
              <Pressable
                onPress={() => setProductMenuOpen(true)}
                style={({pressed}) => [
                  styles.addProductBtn,
                  {borderColor: '#6fc6e0'},
                  pressed && {opacity: 0.85},
                ]}>
                <Icon source="plus-circle" size={18} color="#6fc6e0" />
                <Text style={styles.addProductBtnText}>Ajouter un article du catalogue</Text>
              </Pressable>
            }>
            <ScrollView style={{maxHeight: 320}}>
              {products.map(p => (
                <Menu.Item
                  key={p.id}
                  title={`${p.name} (${p.code}) - ${formatMoney(p.price)}`}
                  leadingIcon="package-variant"
                  onPress={() => addProductToOrder(p)}
                />
              ))}
            </ScrollView>
          </Menu>

          {/* Liste des lignes de commande */}
          {items.length === 0 ? (
            <View style={styles.emptyItemsBox}>
              <Icon source="cart-outline" size={32} color="rgba(255, 255, 255, 0.2)" />
              <Text style={[styles.emptyItemsText, {color: theme.colors.onSurfaceVariant}]}>
                Aucun article ajouté. Utilisez le catalogue ou le scanner de code-barres.
              </Text>
            </View>
          ) : (
            <View style={styles.itemsListWrap}>
              {items.map((item, index) => {
                const lineTotal = Number(item.price) * item.quantity;
                return (
                  <View
                    key={`${item.product}-${index}`}
                    style={[
                      styles.itemRowCard,
                      {
                        backgroundColor: isDark ? '#111722' : '#F8FAFC',
                        borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.06)',
                      },
                    ]}>
                    <View style={styles.itemMainInfo}>
                      <View style={styles.itemHeaderLine}>
                        <Text style={[styles.itemProductName, {color: theme.colors.onSurface}]} numberOfLines={1}>
                          {item.product_name}
                        </Text>
                        <Pressable
                          onPress={() => removeItem(index)}
                          style={styles.deleteItemBtn}>
                          <Icon source="trash-can-outline" size={16} color="#FF4757" />
                        </Pressable>
                      </View>

                      <Text style={[styles.itemProductRef, {color: theme.colors.onSurfaceVariant}]}>
                        Réf : {item.product_ref}
                      </Text>

                      <View style={styles.itemControlsRow}>
                        {/* Prix unitaire d'achat */}
                        <View style={styles.unitPriceWrap}>
                          <Text style={[styles.controlMiniLabel, {color: theme.colors.onSurfaceVariant}]}>
                            Prix unitaire ({getCurrencyUnit()})
                          </Text>
                          <TextInput
                            mode="outlined"
                            dense
                            keyboardType="numeric"
                            value={String(item.price)}
                            onChangeText={val => updatePrice(index, val)}
                            style={styles.priceInput}
                            outlineStyle={{borderRadius: 8}}
                          />
                        </View>

                        {/* Sélecteur de quantité */}
                        <View style={styles.quantityStepperWrap}>
                          <Text style={[styles.controlMiniLabel, {color: theme.colors.onSurfaceVariant}]}>
                            Quantité
                          </Text>
                          <View style={styles.stepperContainer}>
                            <Pressable
                              onPress={() => updateQuantity(index, -1)}
                              style={styles.stepperBtn}>
                              <Icon source="minus" size={14} color={theme.colors.onSurface} />
                            </Pressable>
                            <Text style={[styles.stepperValue, {color: theme.colors.onSurface}]}>
                              {item.quantity}
                            </Text>
                            <Pressable
                              onPress={() => updateQuantity(index, 1)}
                              style={styles.stepperBtn}>
                              <Icon source="plus" size={14} color={theme.colors.onSurface} />
                            </Pressable>
                          </View>
                        </View>

                        {/* Sous-total de ligne */}
                        <View style={styles.lineTotalWrap}>
                          <Text style={[styles.controlMiniLabel, {color: theme.colors.onSurfaceVariant}]}>
                            Sous-total
                          </Text>
                          <Text style={styles.lineTotalValue}>
                            {formatMoney(lineTotal)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Surface>

        {/* Mode de règlement & Notes */}
        <Surface
          style={[
            styles.cardSection,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
          ]}
          elevation={0}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionHeaderIconWrap, {backgroundColor: 'rgba(255, 165, 2, 0.1)'}]}>
              <Icon source="cash-register" size={18} color="#FFA502" />
            </View>
            <Text style={[styles.sectionHeading, {color: theme.colors.onSurface}]}>
              Conditions & Notes
            </Text>
          </View>

          <Text style={[styles.fieldLabel, {color: theme.colors.onSurfaceVariant}]}>
            Mode de paiement prévu
          </Text>
          <View style={styles.paymentMethodsRow}>
            {[
              {id: 'virement', label: 'Virement', icon: 'bank-transfer'},
              {id: 'check', label: 'Chèque', icon: 'checkbook'},
              {id: 'cash', label: 'Espèces', icon: 'cash'},
              {id: 'card', label: 'Carte', icon: 'credit-card'},
            ].map(m => {
              const active = paymentMethod === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setPaymentMethod(m.id as any)}
                  style={[
                    styles.paymentMethodChip,
                    {
                      backgroundColor: active
                        ? 'rgba(0, 229, 153, 0.15)'
                        : isDark
                        ? '#111722'
                        : '#F1F5F9',
                      borderColor: active ? '#6fc6e0' : 'transparent',
                    },
                  ]}>
                  <Icon
                    source={m.icon}
                    size={16}
                    color={active ? '#6fc6e0' : theme.colors.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      styles.paymentMethodChipText,
                      {color: active ? '#6fc6e0' : theme.colors.onSurface},
                    ]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, {marginTop: spacing.md, color: theme.colors.onSurfaceVariant}]}>
            Notes internes / Référence bon de livraison fournisseur
          </Text>
          <TextInput
            mode="outlined"
            placeholder="Ex: Facture proforma N° 4589, livraison prévue par transporteur..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={styles.notesInput}
            outlineStyle={{borderRadius: 12}}
          />
        </Surface>

        {/* Récapitulatif Financier */}
        <Surface
          style={[
            styles.cardSection,
            styles.summarySection,
            {borderColor: 'rgba(0, 229, 153, 0.3)'},
          ]}
          elevation={0}>
          <Text style={[styles.summaryTitle, {color: theme.colors.onSurface}]}>
            Total Approvisionnement
          </Text>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, {color: theme.colors.onSurfaceVariant}]}>Nombre de références</Text>
            <Text style={[styles.summaryVal, {color: theme.colors.onSurface}]}>{items.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, {color: theme.colors.onSurfaceVariant}]}>Nombre total d'unités</Text>
            <Text style={[styles.summaryVal, {color: theme.colors.onSurface}]}>
              {items.reduce((acc, it) => acc + it.quantity, 0)}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryTotalRow}>
            <Text style={styles.totalGrandLabel}>Montant Total :</Text>
            <Text style={styles.totalGrandVal}>
              {formatMoney(totalHT)}
            </Text>
          </View>
        </Surface>

        {/* Bouton Validation */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({pressed}) => [
            styles.bottomSubmitBtn,
            submitting && {opacity: 0.6},
            pressed && {opacity: 0.85},
          ]}>
          <Icon source="check-circle-outline" size={20} color="#051A11" />
          <Text style={styles.bottomSubmitBtnText}>
            {submitting
              ? 'Traitement en cours...'
              : isEdit
              ? 'Mettre à jour la commande'
              : 'Créer le bon d’approvisionnement'}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScanned}
        title="Scanner un article à approvisionner"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create<any>({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  topBarTitles: {
    flex: 1,
  },
  screenTitle: {
    fontWeight: '700',
  },
  screenSubtitle: {
    fontSize: 12,
  },
  saveHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6fc6e0',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    gap: 6,
  },
  saveHeaderBtnText: {
    color: '#051A11',
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 40,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 71, 87, 0.12)',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.3)',
    gap: spacing.sm,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 13,
    flex: 1,
  },
  cardSection: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionHeaderIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#6fc6e01a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
  },
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: 4,
  },
  selectorContent: {
    flex: 1,
  },
  selectorLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectorValue: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  supplierSubinfo: {
    fontSize: 12,
    color: '#6fc6e0',
    marginTop: 3,
  },
  scanQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.4)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    gap: 4,
  },
  scanQuickBtnText: {
    color: '#00D2FF',
    fontSize: 12,
    fontWeight: '700',
  },
  addProductBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.md,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: 'rgba(0, 229, 153, 0.04)',
    marginVertical: 4,
  },
  addProductBtnText: {
    color: '#6fc6e0',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyItemsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyItemsText: {
    fontSize: 13,
    textAlign: 'center',
  },
  itemsListWrap: {
    gap: spacing.sm,
    marginTop: 4,
  },
  itemRowCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  itemMainInfo: {
    gap: 6,
  },
  itemHeaderLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemProductName: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  deleteItemBtn: {
    padding: 4,
  },
  itemProductRef: {
    fontSize: 12,
  },
  itemControlsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  unitPriceWrap: {
    minWidth: 100,
  },
  controlMiniLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  priceInput: {
    height: 38,
    fontSize: 13,
  },
  quantityStepperWrap: {
    alignItems: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radii.sm,
    height: 38,
    paddingHorizontal: 4,
  },
  stepperBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 10,
  },
  lineTotalWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  lineTotalValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#6fc6e0',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  paymentMethodsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginTop: 6,
  },
  paymentMethodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    gap: 6,
  },
  paymentMethodChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  notesInput: {
    fontSize: 13,
    marginTop: 6,
  },
  summarySection: {
    backgroundColor: 'rgba(0, 229, 153, 0.05)',
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(0, 229, 153, 0.2)',
    marginVertical: spacing.sm,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  totalGrandLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#6fc6e0',
  },
  totalGrandVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#6fc6e0',
  },
  bottomSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6fc6e0',
    paddingVertical: 14,
    borderRadius: radii.md,
    gap: 8,
    ...shadows.glowGreen,
  },
  bottomSubmitBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 15,
  },
});
