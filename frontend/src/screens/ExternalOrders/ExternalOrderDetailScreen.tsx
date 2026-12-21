import React, {useCallback, useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable} from 'react-native';
import {Text, Button, Dialog, Portal, Icon, useTheme, Surface, TextInput} from 'react-native-paper';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  RouteProp,
  CompositeNavigationProp,
} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {ExternalOrdersStackParamList, DrawerParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {StatusBadge} from '@components/StatusBadge';
import {PermissionGate} from '@components/PermissionGate';
import {externalOrderService} from '@api/services/externalOrderService';
import {ExternalOrder, PaymentMethod} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {FormTextInput} from '@components/FormTextInput';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {formatMoney, getCurrencyUnit} from '@utils/currency';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<ExternalOrdersStackParamList, 'ExternalOrderDetail'>,
  DrawerNavigationProp<DrawerParamList>
>;
type Rt = RouteProp<ExternalOrdersStackParamList, 'ExternalOrderDetail'>;

const paymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'Le montant est requis')
    .refine(v => Number(v) > 0, 'Montant supérieur à 0 requis'),
});
type PaymentFormData = z.infer<typeof paymentSchema>;

export function ExternalOrderDetailScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();

  const [order, setOrder] = useState<ExternalOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentDialog, setPaymentDialog] = useState(false);
  const [receiveDialog, setReceiveDialog] = useState(false);
  const [receiveLines, setReceiveLines] = useState<Record<number, {accepted: string; damaged: string}>>({});
  const [receiveNotes, setReceiveNotes] = useState('');
  const [receiveError, setReceiveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {control, handleSubmit, reset} = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {amount: ''},
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await externalOrderService.get(params.orderId);
      setOrder(data);
    } finally {
      setLoading(false);
    }
  }, [params.orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onAddPayment = async (values: PaymentFormData) => {
    if (!order) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const addedAmt = Number(values.amount);
      const currentPaid = parseFloat(order.total_paid) || 0;
      const totalCost = parseFloat(order.total_price) || 0;
      const newPaid = currentPaid + addedAmt;
      const newRemaining = Math.max(0, totalCost - newPaid);
      await externalOrderService.update(order.id, {
        total_paid: newPaid,
        remaining_price: newRemaining,
        status: newRemaining === 0 ? 'completed' : 'toPay',
      });
      setPaymentDialog(false);
      notifySuccess('Paiement fournisseur enregistré avec succès !');
      reset({amount: ''});
      load();
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openReceiveModal = () => {
    if (!order) return;
    const initial: Record<number, {accepted: string; damaged: string}> = {};
    for (const item of order.items) {
      if (item.id) {
        const rem = item.remaining_quantity ?? item.quantity;
        initial[item.id] = {accepted: String(rem), damaged: '0'};
      }
    }
    setReceiveLines(initial);
    setReceiveNotes('');
    setReceiveError(null);
    setReceiveDialog(true);
  };

  const onSubmitReceive = async () => {
    if (!order) return;
    setReceiving(true);
    setReceiveError(null);
    try {
      const itemsPayload = order.items
        .filter(item => item.id && (item.remaining_quantity ?? item.quantity) > 0)
        .map(item => {
          const entry = receiveLines[item.id!] || {accepted: '0', damaged: '0'};
          return {
            order_item_id: item.id!,
            accepted_quantity: Math.max(0, parseInt(entry.accepted || '0', 10) || 0),
            damaged_quantity: Math.max(0, parseInt(entry.damaged || '0', 10) || 0),
          };
        })
        .filter(l => l.accepted_quantity > 0 || l.damaged_quantity > 0);

      if (itemsPayload.length === 0) {
        setReceiveError('Veuillez saisir au moins une quantité reçue ou endommagée.');
        setReceiving(false);
        return;
      }

      const idempotencyKey = `rec-${order.id}-${Date.now()}`;
      const res = await externalOrderService.receive(order.id, {
        notes: receiveNotes,
        idempotency_key: idempotencyKey,
        items: itemsPayload,
      });
      setReceiveDialog(false);
      notifySuccess('Réception validée', res.detail);
      load();
    } catch (err) {
      setReceiveError(extractErrorMessage(err));
    } finally {
      setReceiving(false);
    }
  };

  if (loading || !order) return <LoadingScreen label="Chargement de la commande fournisseur..." />;

  const remaining = parseFloat(order.remaining_price) || 0;
  const total = parseFloat(order.total_price) || 0;
  const paid = parseFloat(order.total_paid) || 0;
  const isDark = theme.dark;

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* Top Bar */}
      <View style={[styles.topNav, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()}
          style={({pressed}) => [styles.navCircleBtn, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>

        <View style={styles.navTitleWrap}>
          <Text style={[styles.navOrderNum, {color: theme.colors.onSurface}]}>{order.order_num}</Text>
          <Text style={[styles.navDate, {color: theme.colors.onSurfaceVariant}]}>
            {order.date ? format(new Date(order.date), 'dd/MM/yyyy à HH:mm') : 'N/A'}
          </Text>
        </View>

        <PermissionGate privilege="edit_order">
          <Pressable
            onPress={() => navigation.navigate('ExternalOrderForm', {orderId: order.id})}
            style={({pressed}) => [styles.editBtn, pressed && {opacity: 0.8}]}>
            <Icon source="pencil-outline" size={16} color={theme.colors.primary} />
            <Text style={[styles.editBtnText, {color: theme.colors.primary}]}>Modifier</Text>
          </Pressable>
        </PermissionGate>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* En-tête Statut & Fournisseur */}
        <Surface
          style={[
            styles.heroCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
          ]}
          elevation={0}>
          <View style={styles.heroTop}>
            <View style={styles.heroLeft}>
              <View style={styles.supplierAvatar}>
                <Icon source="truck-outline" size={20} color={theme.colors.primary} />
              </View>
              <View>
                <Text style={[styles.supplierNameText, {color: theme.colors.onSurface}]}>
                  {order.supplier_name || 'Fournisseur Inconnu'}
                </Text>
                <Text style={[styles.subLabel, {color: theme.colors.onSurfaceVariant}]}>
                  Bon d'approvisionnement #{order.id}
                </Text>
              </View>
            </View>
            <StatusBadge status={order.status} />
          </View>

          {order.description ? (
            <View
              style={[
                styles.descriptionBox,
                {backgroundColor: theme.colors.surfaceVariant},
              ]}>
              <Icon source="note-text-outline" size={16} color="#00D2FF" />
              <Text style={[styles.descriptionText, {color: theme.colors.onSurfaceVariant}]}>
                {order.description}
              </Text>
            </View>
          ) : null}
        </Surface>

        {/* Synthèse Financière */}
        <View style={styles.kpiRow}>
          <Surface
            style={[
              styles.kpiCard,
              {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
            ]}
            elevation={0}>
            <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>Total d'achat</Text>
            <Text style={[styles.kpiVal, {color: theme.colors.onSurface}]}>
              {formatMoney(total)}
            </Text>
          </Surface>

          <Surface
            style={[
              styles.kpiCard,
              {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
            ]}
            elevation={0}>
            <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>Montant Réglé</Text>
            <Text style={[styles.kpiVal, {color: theme.colors.primary}]}>
              {formatMoney(paid)}
            </Text>
          </Surface>

          <Surface
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: remaining > 0 ? 'rgba(255, 71, 87, 0.4)' : (theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'),
              },
            ]}
            elevation={0}>
            <Text style={[styles.kpiLabel, {color: theme.colors.onSurfaceVariant}]}>Solde Restant</Text>
            <Text
              style={[
                styles.kpiVal,
                {color: remaining > 0 ? theme.colors.error : theme.colors.primary},
              ]}>
              {formatMoney(remaining)}
            </Text>
          </Surface>
        </View>

        {/* Bouton Réceptionner les marchandises en stock */}
        {order.status !== 'completed' && order.status !== 'cancelled' && (
          <PermissionGate privilege="edit_order">
            <Pressable
              onPress={openReceiveModal}
              disabled={receiving}
              style={({pressed}) => [styles.receiveBtn, (pressed || receiving) && {opacity: 0.85}]}>
              <Icon source="package-down" size={18} color={theme.colors.onPrimary} />
              <Text style={[styles.receiveBtnText, {color: theme.colors.onPrimary}]}>
                {receiving ? 'Réception en cours...' : 'Réceptionner (Totale ou Partielle)'}
              </Text>
            </Pressable>
          </PermissionGate>
        )}

        {/* Bouton Enregistrer Paiement / Acompte */}
        {remaining > 0 && (
          <PermissionGate privilege="edit_order">
            <Pressable
              onPress={() => {
                reset({amount: String(remaining)});
                setPaymentDialog(true);
              }}
              style={({pressed}) => [styles.paymentBtn, pressed && {opacity: 0.85}]}>
              <Icon source="cash-plus" size={18} color={theme.colors.onPrimary} />
              <Text style={[styles.paymentBtnText, {color: theme.colors.onPrimary}]}>
                Enregistrer un paiement fournisseur ({formatMoney(remaining)})
              </Text>
            </Pressable>
          </PermissionGate>
        )}

        {/* Détail des Articles */}
        <Surface
          style={[
            styles.itemsCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)'},
          ]}
          elevation={0}>
          <View style={styles.sectionHeader}>
            <Icon source="format-list-bulleted" size={18} color={theme.colors.primary} />
            <Text style={[styles.sectionHeading, {color: theme.colors.onSurface}]}>
              Articles commandés ({order.items.length})
            </Text>
          </View>

          <View style={styles.itemsList}>
            {order.items.map((item, idx) => {
              const lineTotal = Number(item.price) * item.quantity;
              return (
                <View
                  key={idx}
                  style={[
                    styles.itemRow,
                    {
                      backgroundColor: theme.colors.surfaceVariant,
                      borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.06)',
                    },
                  ]}>
                  <View style={styles.itemInfo}>
                    <Text style={[styles.itemName, {color: theme.colors.onSurface}]}>{item.product_name}</Text>
                    <Text style={[styles.itemRef, {color: theme.colors.onSurfaceVariant}]}>
                      Réf: {item.product_ref} • {item.quantity} × {formatMoney(item.price)}
                    </Text>
                    {(item.received_quantity !== undefined || item.damaged_quantity !== undefined) && (
                      <Text style={{color: theme.colors.primary, fontSize: 11, fontWeight: '600', marginTop: 2}}>
                        Reçus: {item.received_quantity ?? 0} • Endommagés: {item.damaged_quantity ?? 0} • Reliquat: {item.remaining_quantity ?? item.quantity}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.itemTotal, {color: theme.colors.primary}]}>
                    {formatMoney(lineTotal)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Surface>
      </ScrollView>

      {/* Modal Ajout Paiement */}
      <Portal>
        <Dialog
          visible={paymentDialog}
          onDismiss={() => setPaymentDialog(false)}
          style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Title style={{color: theme.colors.onSurface}}>Paiement Fournisseur</Dialog.Title>
          <Dialog.Content>
            {serverError && (
              <Text style={{color: '#FF4757', marginBottom: spacing.sm}}>{serverError}</Text>
            )}
            <Text style={{color: theme.colors.onSurfaceVariant, marginBottom: spacing.md}}>
              Montant restant à payer : {formatMoney(remaining)}
            </Text>
            <FormTextInput
              control={control}
              name="amount"
              label={`Montant réglé (${getCurrencyUnit()})`}
              keyboardType="numeric"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor={theme.colors.onSurfaceVariant} onPress={() => setPaymentDialog(false)}>
              Annuler
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              loading={submitting}
              disabled={submitting}
              onPress={handleSubmit(onAddPayment)}>
              Valider
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Modal Réception Totale ou Partielle */}
        <Dialog
          visible={receiveDialog}
          onDismiss={() => setReceiveDialog(false)}
          style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Title style={{color: theme.colors.onSurface}}>Réception marchandises</Dialog.Title>
          <Dialog.ScrollArea style={{maxHeight: 360}}>
            <ScrollView style={{paddingVertical: spacing.sm}}>
              {receiveError && (
                <Text style={{color: '#FF4757', marginBottom: spacing.sm}}>{receiveError}</Text>
              )}
              {order.items
                .filter(it => it.id && (it.remaining_quantity ?? it.quantity) > 0)
                .map(item => {
                  const rem = item.remaining_quantity ?? item.quantity;
                  const entry = receiveLines[item.id!] || {accepted: String(rem), damaged: '0'};
                  return (
                    <View key={item.id} style={{marginBottom: spacing.md}}>
                      <Text style={{color: theme.colors.onSurface, fontWeight: '700'}}>
                        {item.product_name} (Reliquat: {rem})
                      </Text>
                      <View style={{flexDirection: 'row', gap: spacing.sm, marginTop: 6}}>
                        <TextInput
                          mode="outlined"
                          label="Acceptés (stock)"
                          value={entry.accepted}
                          keyboardType="numeric"
                          onChangeText={val =>
                            setReceiveLines(prev => ({
                              ...prev,
                              [item.id!]: {...entry, accepted: val},
                            }))
                          }
                          style={{flex: 1}}
                        />
                        <TextInput
                          mode="outlined"
                          label="Endommagés"
                          value={entry.damaged}
                          keyboardType="numeric"
                          onChangeText={val =>
                            setReceiveLines(prev => ({
                              ...prev,
                              [item.id!]: {...entry, damaged: val},
                            }))
                          }
                          style={{flex: 1}}
                        />
                      </View>
                    </View>
                  );
                })}
              <TextInput
                mode="outlined"
                label="Observations / Bon de livraison fournisseur"
                value={receiveNotes}
                onChangeText={setReceiveNotes}
                style={{marginTop: spacing.xs}}
              />
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button textColor={theme.colors.onSurfaceVariant} onPress={() => setReceiveDialog(false)}>
              Annuler
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              loading={receiving}
              disabled={receiving}
              onPress={onSubmitReceive}>
              Valider la réception
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create<any>({
  container: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  navCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleWrap: {
    flex: 1,
  },
  navOrderNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  navDate: {
    fontSize: 12,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6fc6e01f',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 153, 0.3)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    gap: 4,
  },
  editBtnText: {
    color: '#6fc6e0',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  supplierAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6fc6e01f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supplierNameText: {
    fontSize: 16,
    fontWeight: '700',
  },
  subLabel: {
    fontSize: 12,
  },
  descriptionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    marginTop: 4,
  },
  descriptionText: {
    fontSize: 13,
    flex: 1,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
    textAlign: 'center',
  },
  kpiVal: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  paymentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6fc6e0',
    paddingVertical: 12,
    borderRadius: radii.md,
    gap: 8,
    ...shadows.glowGreen,
  },
  paymentBtnText: {
    color: '#051A11',
    fontWeight: '700',
    fontSize: 14,
  },
  receiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00D2FF',
    paddingVertical: 12,
    borderRadius: radii.md,
    gap: 8,
    marginBottom: 10,
    elevation: 3,
  },
  receiveBtnText: {
    color: '#051A11',
    fontWeight: '700',
    fontSize: 14,
  },
  itemsCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemsList: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  itemInfo: {
    flex: 1,
    marginRight: spacing.sm,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
  },
  itemRef: {
    fontSize: 12,
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#6fc6e0',
  },
});
