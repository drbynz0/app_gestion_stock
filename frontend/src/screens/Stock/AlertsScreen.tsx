import React, {useCallback, useState} from 'react';
import {View, StyleSheet, ScrollView, RefreshControl, Pressable} from 'react-native';
import {Text, Surface, Icon, useTheme} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {ErrorState} from '@components/ErrorState';
import {SkeletonList} from '@components/SkeletonLoader';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {stockService, StockAlertsResponse} from '@api/services/stockService';
import {spacing, radii} from '@theme/theme';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = DrawerNavigationProp<DrawerParamList, 'Alerts'>;

export function AlertsScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [alerts, setAlerts] = useState<StockAlertsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await stockService.getAlerts();
      setAlerts(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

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

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.openDrawer()}
        badgeCount={alerts?.total_alerts ?? 0}
      />

      <View style={[styles.headerWrap, {backgroundColor: theme.colors.background}]}>
        <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
          Centre d'alertes
        </Text>
        <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
          {alerts ? `${alerts.total_alerts} alerte${alerts.total_alerts !== 1 ? 's' : ''} active${alerts.total_alerts !== 1 ? 's' : ''}` : 'Chargement...'}
        </Text>
      </View>

      {loading && !alerts ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={5} />
        </View>
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : !alerts || alerts.total_alerts === 0 ? (
        <EmptyState
          icon="check-decagram-outline"
          title="Aucune alerte active"
          description="Tous les stocks, réceptions et inventaires sont à jour."
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#6fc6e0" />}>
          {alerts.out_of_stock.length > 0 && (
            <AlertSection
              title={`Ruptures de stock (${alerts.out_of_stock.length})`}
              icon="close-circle-outline"
              color="#FF4757"
              onPressAction={() => navigation.navigate('Products')}>
              {alerts.out_of_stock.map(p => (
                <Text key={p.id} style={[styles.rowText, {color: theme.colors.onSurface}]}>
                  • {p.name} ({p.code}) — 0 en stock
                </Text>
              ))}
            </AlertSection>
          )}

          {alerts.low_stock.length > 0 && (
            <AlertSection
              title={`Stock critique (${alerts.low_stock.length})`}
              icon="alert-outline"
              color="#FFA502"
              onPressAction={() => navigation.navigate('Products')}>
              {alerts.low_stock.map(p => (
                <Text key={p.id} style={[styles.rowText, {color: theme.colors.onSurface}]}>
                  • {p.name} ({p.code}) — {p.stock} restant{p.stock > 1 ? 's' : ''}
                </Text>
              ))}
            </AlertSection>
          )}

          {alerts.pending_external_orders.length > 0 && (
            <AlertSection
              title={`Réceptions attendues (${alerts.pending_external_orders.length})`}
              icon="truck-delivery-outline"
              color="#00D2FF"
              onPressAction={() => navigation.navigate('ExternalOrders')}>
              {alerts.pending_external_orders.map(o => (
                <Text key={o.id} style={[styles.rowText, {color: theme.colors.onSurface}]}>
                  • #{o.order_num} ({o.supplier_name}) — {o.status === 'processing' ? 'Réception partielle' : 'En attente'}
                </Text>
              ))}
            </AlertSection>
          )}

          {alerts.open_inventories.length > 0 && (
            <AlertSection
              title={`Inventaires en cours (${alerts.open_inventories.length})`}
              icon="clipboard-edit-outline"
              color="#A55EEA"
              onPressAction={() => navigation.navigate('Inventories')}>
              {alerts.open_inventories.map(inv => (
                <Text key={inv.id} style={[styles.rowText, {color: theme.colors.onSurface}]}>
                  • {inv.name} ({inv.status})
                </Text>
              ))}
            </AlertSection>
          )}
        </ScrollView>
      )}

      <FloatingBottomNav activeTab="Dashboard" onTabPress={handleTabPress} visible={chromeVisible} />
    </View>
  );
}

function AlertSection({
  title,
  icon,
  color,
  onPressAction,
  children,
}: {
  title: string;
  icon: string;
  color: string;
  onPressAction: () => void;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <Surface
      style={[
        styles.sectionCard,
        {backgroundColor: theme.colors.surface, borderColor: `${color}40`, borderLeftColor: color, borderLeftWidth: 3},
      ]}
      elevation={0}>
      <View style={styles.sectionHeader}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Icon source={icon} size={20} color={color} />
          <Text style={[styles.sectionTitle, {color}]}>{title}</Text>
        </View>
        <Pressable onPress={onPressAction}>
          <Text style={{color, fontSize: 12, fontWeight: '700'}}>Ouvrir ›</Text>
        </Pressable>
      </View>
      <View style={{gap: 6}}>{children}</View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  headerWrap: {paddingHorizontal: spacing.md, marginBottom: spacing.sm},
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {opacity: 0.6, fontSize: 12, marginTop: 2},
  scroll: {padding: spacing.md, paddingBottom: 120, gap: spacing.md},
  sectionCard: {borderRadius: radii.lg, borderWidth: 1, padding: spacing.md, gap: spacing.sm},
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  sectionTitle: {fontWeight: '800', fontSize: 14},
  rowText: {fontSize: 13, lineHeight: 19},
});
