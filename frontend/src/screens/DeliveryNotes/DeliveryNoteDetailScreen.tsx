import React, {useCallback, useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable} from 'react-native';
import {Text, Icon, useTheme, Surface, Divider} from 'react-native-paper';
import {useFocusEffect, useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DeliveryNotesStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {deliveryNoteService} from '@api/services/deliveryNoteService';
import {DeliveryNote} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {fr} from 'date-fns/locale';
import {formatMoney} from '@utils/currency';

type Nav = NativeStackNavigationProp<DeliveryNotesStackParamList, 'DeliveryNoteDetail'>;
type Rt = RouteProp<DeliveryNotesStackParamList, 'DeliveryNoteDetail'>;

export function DeliveryNoteDetailScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const [note, setNote] = useState<DeliveryNote | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setNote(await deliveryNoteService.get(params.noteId));
    } finally {
      setLoading(false);
    }
  }, [params.noteId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading || !note) return <LoadingScreen label="Chargement du bon de livraison..." />;

  const formattedDate = note.date
    ? format(new Date(note.date), 'EEEE d MMMM yyyy', {locale: fr})
    : 'Date inconnue';

  const totalAmount = note.items.reduce(
    (sum, item) => sum + (Number(item.unit_price) * item.quantity),
    0,
  );

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.08)',
          },
        ]}>
        <Pressable
          onPress={() => params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()}
          style={({pressed}) => [styles.backBtn, {backgroundColor: theme.colors.surfaceVariant}, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>

        <View style={styles.topBarCenter}>
          <Text style={[styles.topBarTitle, {color: theme.colors.onSurface}]}>
            {note.note_number}
          </Text>
          <Text style={[styles.topBarSub, {color: theme.colors.onSurfaceVariant}]}>
            Bon de livraison
          </Text>
        </View>

        {/* Status pill */}
        <View style={styles.statusPill}>
          <Icon source="truck-check-outline" size={14} color="#6fc6e0" />
          <Text style={styles.statusPillText}>Émis</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* Hero Card - Delivery info */}
        <Surface
          style={[
            styles.heroCard,
            {backgroundColor: theme.colors.surface, borderColor: 'rgba(0, 210, 255, 0.25)'},
          ]}
          elevation={0}>
          <View style={styles.heroHeader}>
            <View style={styles.heroBadge}>
              <Icon source="truck-delivery-outline" size={20} color="#00D2FF" />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={[styles.clientName, {color: theme.colors.onSurface}]}>
                {note.client_name}
              </Text>
              {note.client_address ? (
                <Text style={[styles.clientAddress, {color: theme.colors.onSurfaceVariant}]}>
                  {note.client_address}
                </Text>
              ) : null}
            </View>
          </View>

          <View
            style={[
              styles.infoGrid,
              {borderTopColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.07)'},
            ]}>
            <View style={styles.infoItem}>
              <Text style={[styles.infoLabel, {color: theme.colors.onSurfaceVariant}]}>
                Date de livraison
              </Text>
              <Text style={[styles.infoValue, {color: theme.colors.onSurface}]}>
                {formattedDate}
              </Text>
            </View>
            <View style={[styles.infoItem, styles.infoItemBorder, {borderLeftColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.07)'}]}>
              <Text style={[styles.infoLabel, {color: theme.colors.onSurfaceVariant}]}>
                Préparé par
              </Text>
              <Text style={[styles.infoValue, {color: theme.colors.onSurface}]}>
                {note.prepared_by || '—'}
              </Text>
            </View>
            <View style={[styles.infoItem, styles.infoItemBorder, {borderLeftColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.07)'}]}>
              <Text style={[styles.infoLabel, {color: theme.colors.onSurfaceVariant}]}>
                N° Commande
              </Text>
              <Text style={[styles.infoValue, {color: '#00D2FF'}]}>
                {note.order_num}
              </Text>
            </View>
          </View>
        </Surface>

        {/* Articles Section */}
        <Surface
          style={[
            styles.sectionCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.07)'},
          ]}
          elevation={0}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconWrap}>
              <Icon source="package-variant-closed" size={16} color="#6fc6e0" />
            </View>
            <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
              Articles expédiés ({note.items.length})
            </Text>
          </View>

          {note.items.map((item, idx) => {
            const lineTotal = Number(item.unit_price) * item.quantity;
            return (
              <View key={idx}>
                {idx > 0 && (
                  <View style={[styles.itemDivider, {backgroundColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.05)'}]} />
                )}
                <View style={styles.itemRow}>
                  <View style={styles.itemQtyBadge}>
                    <Text style={styles.itemQtyText}>{item.quantity}×</Text>
                  </View>
                  <Text
                    style={[styles.itemDesc, {color: theme.colors.onSurface}]}
                    numberOfLines={2}>
                    {item.description}
                  </Text>
                  <View style={{alignItems: 'flex-end'}}>
                    <Text style={[styles.itemPrice, {color: '#6fc6e0'}]}>
                      {formatMoney(lineTotal)}
                    </Text>
                    <Text style={[styles.itemUnitPrice, {color: theme.colors.onSurfaceVariant}]}>
                      {formatMoney(item.unit_price)}/u
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          {/* Total */}
          <View
            style={[
              styles.totalRow,
              {borderTopColor: 'rgba(0, 229, 153, 0.2)'},
            ]}>
            <Text style={[styles.totalLabel, {color: theme.colors.onSurfaceVariant}]}>
              Total articles
            </Text>
            <Text style={styles.totalValue}>
              {formatMoney(totalAmount)}
            </Text>
          </View>
        </Surface>

        {/* Comments Section */}
        {note.comments ? (
          <Surface
            style={[
              styles.sectionCard,
              {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant || 'rgba(255,255,255,0.07)'},
            ]}
            elevation={0}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconWrap, {backgroundColor: 'rgba(255, 165, 2, 0.1)'}]}>
                <Icon source="comment-text-outline" size={16} color="#FFA502" />
              </View>
              <Text style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                Commentaires
              </Text>
            </View>
            <Text style={[styles.commentsText, {color: theme.colors.onSurfaceVariant}]}>
              {note.comments}
            </Text>
          </Surface>
        ) : null}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create<any>({
  root: {flex: 1},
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
  topBarCenter: {flex: 1},
  topBarTitle: {
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: -0.3,
  },
  topBarSub: {
    fontSize: 12,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6fc6e01f',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 153, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  statusPillText: {
    color: '#6fc6e0',
    fontSize: 11,
    fontWeight: '800',
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
  },
  heroBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 210, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.2)',
  },
  clientName: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  clientAddress: {
    fontSize: 13,
    marginTop: 2,
  },
  infoGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  infoItem: {
    flex: 1,
    padding: spacing.sm,
    paddingVertical: 12,
  },
  infoItemBorder: {
    borderLeftWidth: 1,
  },
  infoLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCard: {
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
  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#6fc6e01a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    gap: spacing.sm,
  },
  itemDivider: {
    height: 1,
    marginHorizontal: -spacing.md,
  },
  itemQtyBadge: {
    minWidth: 32,
    height: 24,
    backgroundColor: '#6fc6e01a',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  itemQtyText: {
    color: '#6fc6e0',
    fontSize: 12,
    fontWeight: '800',
  },
  itemDesc: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '800',
  },
  itemUnitPrice: {
    fontSize: 11,
    marginTop: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#6fc6e0',
  },
  commentsText: {
    fontSize: 14,
    lineHeight: 22,
  },
});
