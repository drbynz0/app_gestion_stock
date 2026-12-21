import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput,
  HelperText,
  Menu,
  Icon,
  useTheme,
  Surface,
} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DeliveryNotesStackParamList} from '@app-types/navigation';
import {deliveryNoteService} from '@api/services/deliveryNoteService';
import {internalOrderService} from '@api/services/internalOrderService';
import {customerService} from '@api/services/customerService';
import {InternalOrder, DeliveryItem} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {generateReference} from '@utils/orderNumber';
import {useAuthStore} from '@store/authStore';
import {spacing, radii, shadows} from '@theme/theme';
import {formatDate} from '@utils/formatters';
import {SkeletonLoader} from '@components/SkeletonLoader';

type Nav = NativeStackNavigationProp<DeliveryNotesStackParamList, 'DeliveryNoteForm'>;
type Rt = RouteProp<DeliveryNotesStackParamList, 'DeliveryNoteForm'>;

export function DeliveryNoteFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const currentUser = useAuthStore(s => s.user);

  const [orders, setOrders] = useState<InternalOrder[]>([]);
  const [orderMenuOpen, setOrderMenuOpen] = useState(false);
  const [linkedOrder, setLinkedOrder] = useState<InternalOrder | null>(null);
  const [linkedItems, setLinkedItems] = useState<DeliveryItem[]>([]);
  const [loadingOrder, setLoadingOrder] = useState(false);

  const [noteNumber, setNoteNumber] = useState(generateReference('BL'));
  const [clientName, setClientName] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [orderNum, setOrderNum] = useState('');
  const [preparedBy, setPreparedBy] = useState(
    currentUser
      ? `${currentUser.first_name} ${currentUser.last_name}`.trim() || currentUser.username
      : '',
  );
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLinkedToOrder = !!linkedOrder;

  useEffect(() => {
    internalOrderService
      .list()
      .then(all => setOrders(all.filter(o => o.status === 'completed' || o.status === 'toPay')))
      .catch(() => setOrders([]));
  }, []);

  const applyOrder = async (order: InternalOrder) => {
    setLoadingOrder(true);
    setOrderMenuOpen(false);
    try {
      setLinkedOrder(order);
      setOrderNum(order.order_num);
      setClientName(order.client_name);
      setClientAddress(order.shipping_address || '');

      if (order.source !== 'storefront' && order.client_id > 0) {
        try {
          const customer = await customerService.get(order.client_id);
          setClientAddress(customer.address);
        } catch {
          // Keep the address already stored on the order when the CRM record is unavailable.
        }
      }

      setLinkedItems(
        order.items.map(item => ({
          product_code: item.product_ref,
          description: item.product_name,
          quantity: item.quantity,
          unit_price: Number(item.price),
        })),
      );
    } finally {
      setLoadingOrder(false);
    }
  };

  const clearLinkedOrder = () => {
    setLinkedOrder(null);
    setLinkedItems([]);
    setOrderNum('');
    setClientName('');
    setClientAddress('');
  };

  useEffect(() => {
    if (params?.orderId) {
      setLoadingOrder(true);
      internalOrderService
        .get(params.orderId)
        .then(applyOrder)
        .catch(() => setError('Impossible de charger la commande sélectionnée.'))
        .finally(() => setLoadingOrder(false));
    }
  }, [params?.orderId]);

  const handleSubmit = async () => {
    if (!noteNumber.trim() || !clientName.trim() || !orderNum.trim()) {
      setError('N° de bon, client et numéro de commande sont requis.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await deliveryNoteService.create({
        note_number: noteNumber.trim(),
        date: new Date().toISOString(),
        client_id: linkedOrder?.source === 'storefront' ? null : linkedOrder?.client_id ?? null,
        client_name: clientName.trim(),
        client_address: clientAddress.trim(),
        prepared_by: preparedBy.trim(),
        comments: comments.trim(),
        order_num: orderNum.trim(),
        items: isLinkedToOrder ? linkedItems : [],
      });
      notifySuccess('Bon de livraison créé avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const totalQuantity = linkedItems.reduce((acc, it) => acc + it.quantity, 0);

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
          Nouveau Bon de Livraison
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Card 1 : Commande Source & Autofill */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="truck-delivery-outline" size={18} color="#00D2FF" />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Génération & Commande Liée
            </Text>
          </View>

          <Menu
            visible={orderMenuOpen}
            onDismiss={() => setOrderMenuOpen(false)}
            contentStyle={[styles.menuContent, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
            anchor={
              <Pressable
                onPress={() => setOrderMenuOpen(true)}
                style={[
                  styles.selectBtn,
                  {borderColor: isLinkedToOrder ? '#6fc6e0' : theme.colors.outline},
                ]}>
                <View style={{flex: 1}}>
                  <Text style={[styles.selectLabel, {color: theme.colors.onSurfaceVariant}]}>
                    Commande client associée
                  </Text>
                  <Text style={[styles.selectValue, {color: theme.colors.onSurface}]}>
                    {isLinkedToOrder
                      ? `Commande #${linkedOrder!.order_num} (${linkedOrder!.client_name})`
                      : 'Sélectionner une commande récente...'}
                  </Text>
                </View>
                <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            }>
            {orders.length === 0 ? (
              <Menu.Item title="Aucune commande à livrer" disabled />
            ) : (
              orders.map(o => (
                <Menu.Item
                  key={o.id}
                  title={`${o.order_num} · ${o.client_name} (${formatDate(o.date)})`}
                  onPress={() => applyOrder(o)}
                />
              ))
            )}
          </Menu>

          {loadingOrder && (
            <SkeletonLoader width="100%" height={44} borderRadius={radii.md} style={{marginTop: spacing.sm}} />
          )}

          {isLinkedToOrder && (
            <Pressable
              onPress={clearLinkedOrder}
              style={styles.unlinkBtn}>
              <Icon source="link-off" size={16} color="#FF4757" />
              <Text style={styles.unlinkBtnText}>
                Détacher la commande et saisir manuellement
              </Text>
            </Pressable>
          )}

          <View style={styles.row}>
            <View style={{flex: 1, marginRight: spacing.xs}}>
              <TextInput
                mode="outlined"
                label="N° du Bon (BL)"
                value={noteNumber}
                onChangeText={setNoteNumber}
                style={{marginTop: spacing.sm}}
              />
            </View>
            <View style={{flex: 1, marginLeft: spacing.xs}}>
              <TextInput
                mode="outlined"
                label="N° Commande"
                value={orderNum}
                onChangeText={setOrderNum}
                editable={!isLinkedToOrder}
                style={{marginTop: spacing.sm}}
              />
            </View>
          </View>
        </View>

        {/* Card 2 : Destinataire & Expédition */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="map-marker-outline" size={18} color="#6fc6e0" />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Informations Destinataire
            </Text>
          </View>

          <TextInput
            mode="outlined"
            label="Client / Raison sociale"
            value={clientName}
            onChangeText={setClientName}
            editable={!isLinkedToOrder}
            style={styles.input}
          />
          <TextInput
            mode="outlined"
            label="Adresse complète de livraison"
            value={clientAddress}
            onChangeText={setClientAddress}
            multiline
            numberOfLines={2}
            style={styles.input}
          />
          <TextInput
            mode="outlined"
            label="Préparé par (Opérateur / Vendeur)"
            value={preparedBy}
            onChangeText={setPreparedBy}
            style={styles.input}
          />
        </View>

        {/* Card 3 : Articles à livrer */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="package-variant-closed" size={18} color="#FFA502" />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Colis & Marchandises ({totalQuantity} pièces)
            </Text>
          </View>

          {isLinkedToOrder && linkedItems.length > 0 ? (
            <View style={styles.itemsWrapper}>
              {linkedItems.map((it, i) => (
                <Surface
                  key={i}
                  style={[styles.itemCard, {backgroundColor: theme.colors.background, borderColor: theme.colors.outline}]}
                  elevation={0}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
                    <View style={{flex: 1}}>
                      <Text style={[styles.itemDesc, {color: theme.colors.onSurface}]}>
                        {it.description}
                      </Text>
                      <Text style={[styles.itemCode, {color: theme.colors.onSurfaceVariant}]}>
                        {it.product_code ? `SKU: ${it.product_code}` : 'Code standard'}
                      </Text>
                    </View>
                    <View style={styles.itemQtyBadge}>
                      <Text style={styles.itemQtyText}>× {it.quantity}</Text>
                    </View>
                  </View>
                </Surface>
              ))}
            </View>
          ) : (
            <View style={styles.noItemsBox}>
              <Icon source="alert-circle-outline" size={20} color={theme.colors.onSurfaceVariant} />
              <Text style={[styles.noItemsText, {color: theme.colors.onSurfaceVariant}]}>
                Aucune commande liée : le bon sera émis pour remise directe sans liste d'articles détaillée.
              </Text>
            </View>
          )}

          <TextInput
            mode="outlined"
            label="Instructions de transport / État colis"
            placeholder="Ex: Palette filmée, contrôle visuel effectué..."
            value={comments}
            onChangeText={setComments}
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
            {submitting ? 'Création en cours...' : 'Émettre le bon de livraison'}
          </Text>
          <Icon source="check" size={20} color="#051A11" />
        </Pressable>
      </ScrollView>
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
  unlinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    paddingVertical: 4,
  },
  unlinkBtnText: {
    color: '#FF4757',
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
  },
  input: {
    marginBottom: spacing.sm,
  },
  itemCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
  },
  itemDesc: {
    fontWeight: '700',
    fontSize: 13,
  },
  itemCode: {
    fontSize: 11,
    marginTop: 2,
  },
  itemQtyBadge: {
    backgroundColor: '#6fc6e01f',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  itemQtyText: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 13,
  },
  noItemsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  noItemsText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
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
  itemsWrapper: {
    gap: 8,
  },
});
