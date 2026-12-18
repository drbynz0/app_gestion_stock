import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, Icon, useTheme, Surface} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList, InvoicesStackParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {factureClientService, factureFournisseurService} from '@api/services/factureService';
import {FactureClient, FactureFournisseur} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {formatDate} from '@utils/formatters';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {CompositeNavigationProp} from '@react-navigation/native';
import {formatMoney} from '@utils/currency';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<InvoicesStackParamList, 'InvoiceTabs'>,
  DrawerNavigationProp<DrawerParamList>
>;

export function InvoicesTabsScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const [tab, setTab] = useState<'client' | 'fournisseur'>('client');
  const [clientInvoices, setClientInvoices] = useState<FactureClient[]>([]);
  const [supplierInvoices, setSupplierInvoices] = useState<FactureFournisseur[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ci, si] = await Promise.all([
        factureClientService.list(),
        factureFournisseurService.list(),
      ]);
      setClientInvoices(ci);
      setSupplierInvoices(si);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const data = tab === 'client' ? clientInvoices : supplierInvoices;

  const totalAmount = data.reduce((sum, f) => sum + (f.amount || 0), 0);
  const paidCount = data.filter(f => f.is_paid).length;
  const unpaidCount = data.filter(f => !f.is_paid).length;
  const isDark = theme.dark;
  const {visible: chromeVisible, onScroll} = useScrollVisibility();

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        badgeCount={unpaidCount}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <Text
          variant="headlineSmall"
          style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
          Facturation & Règlements
        </Text>
        <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
          Gestion comptable des ventes et achats
        </Text>

        {/* Tab Toggle Pills */}
        <View style={styles.tabToggleRow}>
          <Pressable
            onPress={() => setTab('client')}
            style={[
              styles.tabBtn,
              {
                backgroundColor: tab === 'client'
                  ? '#6fc6e01f'
                  : (isDark ? '#111722' : '#F1F5F9'),
                borderColor: tab === 'client' ? '#6fc6e0' : 'transparent',
              },
            ]}>
            <Icon
              source="account-cash-outline"
              size={18}
              color={tab === 'client' ? '#6fc6e0' : theme.colors.onSurfaceVariant}
            />
            <Text
              style={[
                styles.tabBtnText,
                {color: tab === 'client' ? '#6fc6e0' : theme.colors.onSurface},
              ]}>
              Factures Clients ({clientInvoices.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTab('fournisseur')}
            style={[
              styles.tabBtn,
              {
                backgroundColor: tab === 'fournisseur'
                  ? 'rgba(0, 210, 255, 0.12)'
                  : (isDark ? '#111722' : '#F1F5F9'),
                borderColor: tab === 'fournisseur' ? '#00D2FF' : 'transparent',
              },
            ]}>
            <Icon
              source="truck-outline"
              size={18}
              color={tab === 'fournisseur' ? '#00D2FF' : theme.colors.onSurfaceVariant}
            />
            <Text
              style={[
                styles.tabBtnText,
                {color: tab === 'fournisseur' ? '#00D2FF' : theme.colors.onSurface},
              ]}>
              Fournisseurs ({supplierInvoices.length})
            </Text>
          </Pressable>
        </View>

        {/* Financial Mini Stats */}
        <Surface
          style={[
            styles.summaryBar,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant || 'rgba(255, 255, 255, 0.06)',
            },
          ]}
          elevation={0}>
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, {color: theme.colors.onSurfaceVariant}]}>
              TOTAL VOL.
            </Text>
            <Text style={[styles.summaryVal, {color: theme.colors.onSurface}]}>
              {formatMoney(totalAmount)}
            </Text>
          </View>
          <View
            style={[
              styles.summaryDivider,
              {backgroundColor: theme.colors.outlineVariant || 'rgba(255, 255, 255, 0.06)'},
            ]}
          />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, {color: theme.colors.onSurfaceVariant}]}>
              RÉGLÉES
            </Text>
            <Text style={[styles.summaryVal, {color: '#6fc6e0'}]}>{paidCount}</Text>
          </View>
          <View
            style={[
              styles.summaryDivider,
              {backgroundColor: theme.colors.outlineVariant || 'rgba(255, 255, 255, 0.06)'},
            ]}
          />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, {color: theme.colors.onSurfaceVariant}]}>
              EN ATTENTE
            </Text>
            <Text style={[styles.summaryVal, {color: unpaidCount > 0 ? '#FF4757' : '#6fc6e0'}]}>
              {unpaidCount}
            </Text>
          </View>
        </Surface>
      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={6} />
        </View>
      ) : data.length === 0 ? (
        <EmptyState
          icon="receipt-text-outline"
          title="Aucune facture enregistrée"
          description={
            tab === 'client'
              ? "Toutes vos factures d'émissions clients apparaîtront ici."
              : "Vos factures de réceptions fournisseurs apparaîtront ici."
          }
        />
      ) : (
        <FlatList
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={data as any[]}
          keyExtractor={f => String(f.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={load}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({item}: {item: any}) => {
            const isClient = tab === 'client';
            const partnerName = isClient
              ? (item as FactureClient).client_name
              : (item as FactureFournisseur).supplier_name;
            const refNum = isClient
              ? (item as FactureClient).order_num
              : (item as FactureFournisseur).order_num;
            const isPaid = item.is_paid;

            return (
              <Pressable onPress={() => navigation.navigate('InvoiceDetail', {invoiceId: item.id, invoiceType: tab})}>
                <Surface
                  style={[
                  styles.invoiceCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant || 'rgba(255, 255, 255, 0.06)',
                  },
                ]}
                  elevation={0}>
                <View style={styles.cardHeader}>
                  <View style={styles.refBadge}>
                    <Icon source="receipt-outline" size={14} color="#6fc6e0" />
                    <Text style={styles.refText}>{refNum}</Text>
                  </View>
                  <View
                    style={[
                      styles.paidBadge,
                      {
                        backgroundColor: isPaid ? '#6fc6e01a' : 'rgba(255, 71, 87, 0.1)',
                        borderColor: isPaid ? 'rgba(0, 229, 153, 0.3)' : 'rgba(255, 71, 87, 0.3)',
                      },
                    ]}>
                    <View
                      style={[
                        styles.dot,
                        {backgroundColor: isPaid ? '#6fc6e0' : '#FF4757'},
                      ]}
                    />
                    <Text
                      style={[
                        styles.paidText,
                        {color: isPaid ? '#6fc6e0' : '#FF4757'},
                      ]}>
                      {isPaid ? 'PAYÉE' : 'IMPAYÉE'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={[styles.partnerName, {color: theme.colors.onSurface}]}>
                    {partnerName || 'Partenaire Commercial'}
                  </Text>
                  <Text style={[styles.dateSub, {color: theme.colors.onSurfaceVariant}]}>
                    Date d'émission : {formatDate(item.date)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.cardFooter,
                    {borderTopColor: theme.colors.outlineVariant || 'rgba(255, 255, 255, 0.05)'},
                  ]}>
                  <Text style={[styles.amountLabel, {color: theme.colors.onSurfaceVariant}]}>
                    MONTANT TOTAL
                  </Text>
                  <Text style={[styles.amountValue, {color: theme.colors.onSurface}]}>
                    {formatMoney(item.amount || 0)}
                  </Text>
                </View>
                </Surface>
              </Pressable>
            );
          }}
        />
      )}

      <FloatingBottomNav activeTab="More" visible={chromeVisible} />

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  detailLoading: {alignItems: 'center', paddingVertical: spacing.lg},
  detailLine: {marginTop: spacing.sm, opacity: 0.75},
  detailAmount: {marginTop: spacing.md, fontWeight: '800'},
  headerSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  tabToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  tabBtnText: {
    fontWeight: '700',
    fontSize: 12,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  summaryVal: {
    fontWeight: '900',
    fontSize: 14,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 24,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 10,
  },
  invoiceCard: {
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  refBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#6fc6e040',
  },
  refText: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 12,
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  paidText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cardBody: {
    marginBottom: spacing.md,
  },
  partnerName: {
    fontWeight: '800',
    fontSize: 16,
  },
  dateSub: {
    fontSize: 12,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  amountLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  amountValue: {
    fontWeight: '900',
    fontSize: 16,
  },
});
