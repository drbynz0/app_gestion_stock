import React, {useCallback, useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable, Platform, Alert, Linking} from 'react-native';
import {Text, Button, Dialog, Portal, Icon, useTheme} from 'react-native-paper';
import {useFocusEffect, useNavigation, useRoute, RouteProp, CompositeNavigationProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {InternalOrdersStackParamList, DrawerParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {StatusBadge} from '@components/StatusBadge';
import {PermissionGate} from '@components/PermissionGate';
import {internalOrderService} from '@api/services/internalOrderService';
import {InternalOrder, Payment, PaymentMethod} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {FormTextInput} from '@components/FormTextInput';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {formatMoney, getCurrencyUnit} from '@utils/currency';
import Toast from 'react-native-toast-message';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<InternalOrdersStackParamList, 'InternalOrderDetail'>,
  DrawerNavigationProp<DrawerParamList>
>;
type Rt = RouteProp<InternalOrdersStackParamList, 'InternalOrderDetail'>;

const paymentSchema = z.object({
  amount: z.string()
    .trim()
    .min(1, 'Le montant est requis')
    .refine(v => Number(v) > 0, 'Montant supérieur à 0 requis'),
});
type PaymentFormData = z.infer<typeof paymentSchema>;

export function InternalOrderDetailScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();

  const [order, setOrder] = useState<InternalOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentDialog, setPaymentDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Gestion Facture & Règlements
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const {control, handleSubmit, reset} = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {amount: ''},
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await internalOrderService.get(params.orderId);
      setOrder(data);
    } finally {
      setLoading(false);
    }
  }, [params.orderId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onAddPayment = async (values: PaymentFormData) => {
    if (!order) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await internalOrderService.addPayment(order.id, {
        amount: Number(values.amount),
        payment_method: 'cash' as PaymentMethod,
      });
      setPaymentDialog(false);
      reset({amount: ''});
      load();
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const onDownloadInvoice = async () => {
    if (!order) return;
    setGeneratingPdf(true);
    try {
      const blob = await internalOrderService.getInvoicePdf(order.id);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `facture-${order.order_num}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        Toast.show({
          type: 'success',
          text1: 'Facture générée',
          text2: `Facture ${order.order_num} prête.`,
        });
      }
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: extractErrorMessage(err, 'Impossible de générer la facture PDF.'),
      });
    } finally {
      setGeneratingPdf(false);
    }
  };

  const onSendInvoice = async () => {
    if (!order) return;
    setSendingEmail(true);
    try {
      const res = await internalOrderService.sendInvoiceEmail(order.id);
      Toast.show({
        type: 'success',
        text1: 'Facture envoyée !',
        text2: res.detail || 'La facture a été transmise au client.',
        visibilityTime: 4000,
      });
    } catch (err: any) {
      const errDetail = err?.response?.data?.detail;
      Toast.show({
        type: 'error',
        text1: 'Envoi non effectué',
        text2: errDetail || extractErrorMessage(err, "Le client n'a pas d'adresse e-mail enregistrée."),
        visibilityTime: 4500,
      });
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading || !order) return <LoadingScreen label="Chargement de la commande..." />;

  const remaining = parseFloat(order.remaining_price) || 0;
  const total = parseFloat(order.total_price) || 0;
  const paid = parseFloat(order.total_paid) || 0;

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* Top Bar */}
      <View style={[styles.topNav, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()}
          style={({pressed}) => [styles.navCircleBtn, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>

        <View style={styles.navTitleWrap}>
          <Text style={[styles.navOrderNum, {color: theme.colors.onSurface}]}>{order.order_num}</Text>
          <Text style={[styles.navDate, {color: theme.colors.onSurfaceVariant}]}>
            {order.date ? format(new Date(order.date), 'dd/MM/yyyy HH:mm') : ''}
          </Text>
        </View>

        <PermissionGate privilege="edit_order">
          <Pressable
            onPress={() => navigation.navigate('InternalOrderForm', {orderId: order.id})}
            style={({pressed}) => [styles.editPill, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}, pressed && {opacity: 0.8}]}>
            <Icon source="pencil-outline" size={16} color={theme.colors.onSurface} />
          </Pressable>
        </PermissionGate>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Client & Status Hero */}
        <View style={[styles.heroCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.heroHeader}>
            <View style={[styles.clientAvatar, {backgroundColor: theme.colors.primaryContainer}]}>
              <Icon source="account" size={22} color={theme.colors.primary} />
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.clientTitle, {color: theme.colors.onSurface}]}>{order.client_name}</Text>
              <Text style={[styles.clientType, {color: theme.colors.onSurfaceVariant}]}>
                Canal: {order.type === 'online' ? 'Vente en ligne' : 'Boutique / Comptoir'}
              </Text>
            </View>
            <StatusBadge status={order.status} />
          </View>

          {/* Payment Progress Summary */}
          <View style={[styles.kpiRow, {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline}]}>
            <View style={styles.kpiItem}>
              <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>TOTAL TTC</Text>
              <Text style={[styles.kpiTotal, {color: theme.colors.onSurface}]}>{formatMoney(total)}</Text>
            </View>
            <View style={styles.kpiItem}>
              <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>DÉJÀ RÉGLÉ</Text>
              <Text style={[styles.kpiPaid, {color: theme.colors.primary}]}>{formatMoney(paid)}</Text>
            </View>
            <View style={styles.kpiItem}>
              <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>RESTE DÛ</Text>
              <Text style={[styles.kpiRemaining, {color: remaining > 0 ? theme.colors.error : theme.colors.primary}]}>
                {formatMoney(remaining)}
              </Text>
            </View>
          </View>
        </View>

        {order.source === 'storefront' && (
          <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
            <View style={styles.cardHeader}>
              <Icon source="web" size={18} color={theme.colors.secondary} />
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Coordonnées du client</Text>
            </View>
            {order.fulfillment_method ? (
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Mode souhaité</Text>
                <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{order.fulfillment_method === 'delivery' ? 'Livraison' : 'Retrait en boutique'}</Text>
              </View>
            ) : null}
            {order.client_phone ? (
              <Pressable onPress={() => Linking.openURL(`tel:${order.client_phone}`)} style={styles.detailRow}>
                <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Téléphone</Text>
                <Text style={[styles.detailVal, {color: theme.colors.primary}]}>{order.client_phone}</Text>
              </Pressable>
            ) : null}
            {order.client_email ? (
              <Pressable onPress={() => Linking.openURL(`mailto:${order.client_email}`)} style={styles.detailRow}>
                <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>E-mail</Text>
                <Text style={[styles.detailVal, {color: theme.colors.primary}]}>{order.client_email}</Text>
              </Pressable>
            ) : null}
            {order.shipping_address ? (
              <View style={[styles.detailRow, {alignItems: 'flex-start'}]}>
                <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Adresse / retrait</Text>
                <Text style={[styles.detailVal, {flex: 1, textAlign: 'right', marginLeft: spacing.md}]}>{order.shipping_address}</Text>
              </View>
            ) : null}
            {order.description ? (
              <View style={{marginTop: spacing.sm}}>
                <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Note du client</Text>
                <Text style={[styles.detailVal, {marginTop: 4}]}>{order.description}</Text>
              </View>
            ) : null}
          </View>
        )}

        {/* Articles List Card */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <Icon source="format-list-bulleted" size={18} color={theme.colors.secondary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Articles commandés ({order.items.length})</Text>
          </View>

          {order.items.map((item, idx) => (
            <View key={idx} style={styles.articleItem}>
              <View style={styles.articleLeft}>
                <View style={[styles.qtyBadge, {backgroundColor: theme.colors.primaryContainer}]}>
                  <Text style={[styles.qtyBadgeText, {color: theme.colors.primary}]}>×{item.quantity}</Text>
                </View>
                <View style={{flex: 1}}>
                  <Text style={[styles.articleName, {color: theme.colors.onSurface}]}>{item.product_name}</Text>
                  <Text style={[styles.articleRef, {color: theme.colors.onSurfaceVariant}]}>Réf: {item.product_ref || 'N/A'}</Text>
                </View>
              </View>
              <Text style={[styles.articlePrice, {color: theme.colors.onSurface}]}>{formatMoney(item.price)}</Text>
            </View>
          ))}
        </View>

        {/* Payments History Card */}
        <View style={[styles.card, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}> 
          <View style={styles.cardHeader}>
            <Icon source="cash-multiple" size={18} color={theme.colors.primary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Historique des règlements</Text>
          </View>

          {order.payments && order.payments.length > 0 ? (
            order.payments.map((p, idx) => (
              <Pressable
                key={p.id ?? idx}
                onPress={() => setSelectedPayment(p)}
                style={({pressed}) => [styles.paymentRow, pressed && {opacity: 0.75}]}>
                <View style={styles.paymentLeft}>
                  <View style={styles.paymentIconWrap}>
                    <Icon source="receipt-text-outline" size={18} color="#6fc6e0" />
                  </View>
                  <View>
                    <Text style={[styles.paymentMethod, {color: theme.colors.onSurface}]}>Règlement {p.payment_method || 'Espèces'}</Text>
                    <Text style={[styles.paymentDate, {color: theme.colors.onSurfaceVariant}]}>
                      {p.date ? format(new Date(p.date), 'dd/MM/yyyy HH:mm') : 'Date inconnue'} · Cliquer pour détails
                    </Text>
                  </View>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <Text style={[styles.paymentAmount, {color: theme.colors.primary}]}>+{formatMoney(p.amount)}</Text>
                  <Icon source="chevron-right" size={16} color={theme.colors.onSurfaceVariant} />
                </View>
              </Pressable>
            ))
          ) : (
            <Text style={[styles.emptyPaymentsText, {color: theme.colors.onSurfaceVariant}]}>Aucun paiement encaissé pour le moment.</Text>
          )}
        </View>

        {/* Quick Action CTA Buttons */}
        <View style={styles.actionsSection}>
          {remaining > 0 && (
            <Pressable
              onPress={() => setPaymentDialog(true)}
              style={({pressed}) => [styles.payBtn, {backgroundColor: theme.colors.primary}, pressed && {opacity: 0.85}]}>
              <Icon source="cash-plus" size={20} color={theme.colors.onPrimary} />
              <Text style={[styles.payBtnText, {color: theme.colors.onPrimary}]}>Enregistrer un encaissement</Text>
            </Pressable>
          )}

          {/* Boutons Facture PDF et Envoi Email */}
          <Pressable
            onPress={onDownloadInvoice}
            disabled={generatingPdf}
            style={({pressed}) => [styles.invoiceBtn, {backgroundColor: theme.colors.primaryContainer, borderColor: theme.colors.outline}, pressed && {opacity: 0.85}]}>
            <Icon source="file-pdf-box" size={20} color={theme.colors.primary} />
            <Text style={[styles.invoiceBtnText, {color: theme.colors.primary}]}>
              {generatingPdf ? 'Génération du PDF...' : 'Générer la Facture PDF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={onSendInvoice}
            disabled={sendingEmail}
            style={({pressed}) => [styles.emailBtn, {backgroundColor: theme.colors.secondaryContainer, borderColor: theme.colors.outline}, pressed && {opacity: 0.85}]}>
            <Icon source="email-send-outline" size={20} color={theme.colors.secondary} />
            <Text style={[styles.emailBtnText, {color: theme.colors.secondary}]}>
              {sendingEmail ? 'Envoi en cours...' : 'Envoyer la Facture au client'}
            </Text>
          </Pressable>

          {(order.status === 'completed' || order.status === 'toPay' || order.status === 'processing') && (
            <PermissionGate privilege="add_order">
              <Pressable
                onPress={() =>
                  navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.navigate('DeliveryNotes', {
                    screen: 'DeliveryNoteForm',
                    params: {orderId: order.id},
                  })
                }
                style={({pressed}) => [styles.deliveryBtn, {backgroundColor: theme.colors.secondaryContainer, borderColor: theme.colors.outline}, pressed && {opacity: 0.8}]}>
                <Icon source="truck-delivery-outline" size={18} color="#A78BFA" />
                <Text style={[styles.deliveryBtnText, {color: theme.colors.onSurface}]}>Générer le Bon de Livraison</Text>
              </Pressable>
            </PermissionGate>
          )}
        </View>
      </ScrollView>

      {/* Payment Details Dialog */}
      <Portal>
        <Dialog
          visible={!!selectedPayment}
          onDismiss={() => setSelectedPayment(null)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: theme.colors.onSurface}]}>Détails du règlement</Dialog.Title>
          <Dialog.Content>
            {selectedPayment ? (
              <View style={{gap: 10}}>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Montant réglé :</Text>
                  <Text style={[styles.detailVal, {color: theme.colors.primary, fontWeight: '800'}]}>
                    {formatMoney(selectedPayment.amount)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Moyen de paiement :</Text>
                  <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{selectedPayment.payment_method || 'Espèces'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Date :</Text>
                  <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>
                    {selectedPayment.date ? format(new Date(selectedPayment.date), 'dd/MM/yyyy HH:mm') : 'Inconnue'}
                  </Text>
                </View>
                {selectedPayment.description ? (
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, {color: theme.colors.onSurfaceVariant}]}>Note :</Text>
                    <Text style={[styles.detailVal, {color: theme.colors.onSurface}]}>{selectedPayment.description}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor={theme.colors.onSurfaceVariant} onPress={() => setSelectedPayment(null)}>
              Fermer
            </Button>
            <Button
              textColor={theme.colors.primary}
              icon="file-pdf-box"
              onPress={() => {
                setSelectedPayment(null);
                onDownloadInvoice();
              }}>
              Générer la facture
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Payment Dialog */}
      <Portal>
        <Dialog
          visible={paymentDialog}
          onDismiss={() => setPaymentDialog(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <Dialog.Title style={[styles.dialogTitle, {color: theme.colors.onSurface}]}>Encaisser un paiement</Dialog.Title>
          <Dialog.Content>
            <Text style={[styles.dialogSub, {color: theme.colors.onSurfaceVariant}]}>
              Solde restant à régler: <Text style={{color: theme.colors.error, fontWeight: '800'}}>{formatMoney(remaining)}</Text>
            </Text>
            <FormTextInput
              control={control}
              name="amount"
              label={`Montant reçu (${getCurrencyUnit()})`}
              keyboardType="numeric"
            />
            {serverError ? (
              <Text style={styles.errorText}>{serverError}</Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor={theme.colors.onSurfaceVariant} onPress={() => setPaymentDialog(false)}>
              Annuler
            </Button>
            <Button textColor={theme.colors.primary} onPress={handleSubmit(onAddPayment)} loading={submitting}>
              Valider l'encaissement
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
  navTitleWrap: {
    alignItems: 'center',
  },
  navOrderNum: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  navDate: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    marginTop: 1,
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
  heroCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.lg,
  },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#6fc6e01f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clientTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  clientType: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  kpiItem: {
    flex: 1,
    alignItems: 'center',
  },
  kpiLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  kpiTotal: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
    marginTop: 3,
  },
  kpiPaid: {
    color: '#6fc6e0',
    fontWeight: '900',
    fontSize: 15,
    marginTop: 3,
  },
  kpiRemaining: {
    fontWeight: '900',
    fontSize: 15,
    marginTop: 3,
  },
  card: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  articleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  articleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  qtyBadge: {
    backgroundColor: 'rgba(0, 210, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  qtyBadgeText: {
    color: '#00D2FF',
    fontSize: 12,
    fontWeight: '800',
  },
  articleName: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  articleRef: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    marginTop: 1,
  },
  articlePrice: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paymentIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6fc6e01a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentMethod: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  paymentDate: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
  },
  paymentAmount: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 14,
  },
  emptyPaymentsText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    fontStyle: 'italic',
  },
  actionsSection: {
    gap: 10,
    marginTop: spacing.sm,
  },
  payBtn: {
    height: 52,
    borderRadius: radii.md,
    backgroundColor: '#6fc6e0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.glowGreen,
  },
  payBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 15,
  },
  invoiceBtn: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
    borderWidth: 1,
    borderColor: '#6fc6e040',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  invoiceBtnText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 14,
  },
  emailBtn: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emailBtnText: {
    color: '#00D2FF',
    fontWeight: '700',
    fontSize: 14,
  },
  deliveryBtn: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deliveryBtnText: {
    color: '#00D2FF',
    fontWeight: '700',
    fontSize: 14,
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
  dialogSub: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 13,
    marginBottom: spacing.md,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 12,
    marginTop: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  detailLabel: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
  },
  detailVal: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
