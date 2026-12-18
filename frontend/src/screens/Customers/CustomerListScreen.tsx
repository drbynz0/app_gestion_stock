import React, {useCallback, useEffect, useState} from 'react';
import { Alert, View, StyleSheet, FlatList, Pressable, RefreshControl, Linking } from 'react-native';
import {Text, Icon, useTheme, Surface} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { CompositeNavigationProp } from '@react-navigation/native';
import { CustomersStackParamList, DrawerParamList } from '@app-types/navigation';
import { ModernHeader } from '@components/ModernHeader';
import { EmptyState } from '@components/EmptyState';
import { SkeletonList } from '@components/SkeletonLoader';
import { PermissionGate } from '@components/PermissionGate';
import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog';
import { AppFAB } from '@components/AppFAB';
import { SwipeableRow } from '@components/SwipeableRow';
import { GmailListItem } from '@components/GmailListItem';
import { customerService } from '@api/services/customerService';
import { Customer } from '@app-types/models';
import { spacing, radii, shadows } from '@theme/theme';
import { haptics } from '@utils/haptics';
import {useWatched} from '@hooks/useWatched';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';
import {FilterMenuButton} from '@components/FilterMenuButton';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<CustomersStackParamList, 'CustomerList'>,
  DrawerNavigationProp<DrawerParamList>
>;

type FilterType = 'ALL' | 'COMP' | 'IND';

export function CustomerListScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<CustomersStackParamList, 'CustomerList'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(route.params?.searchQuery || '');
  useEffect(() => { if (route.params?.searchQuery) setQuery(route.params.searchQuery); }, [route.params?.searchQuery]);
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await customerService.list();
      setCustomers(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (customer: Customer) => {
    setDeleteError(null);
    setCustomerToDelete(customer);
  };

  const deleteCustomer = async () => {
    if (!customerToDelete) return;
    setDeletingId(customerToDelete.id); setDeleteError(null);
    try {
      await customerService.remove(customerToDelete.id);
      setCustomers(current => current.filter(item => item.id !== customerToDelete.id));
      setCustomerToDelete(null);
    } catch {
      setDeleteError("Ce client est peut-Ãªtre liÃ© Ã  une commande. Retirez dâ€™abord les rÃ©fÃ©rences associÃ©es.");
    } finally { setDeletingId(null); }
  };

  const legacyConfirmDelete = (customer: Customer) => {
    Alert.alert(
      'Supprimer ce client ?',
      `Le compte Â« ${customer.name} Â» sera supprimÃ©. VÃ©rifiez qu'il n'est plus utilisÃ© dans une commande.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            setDeletingId(customer.id);
            try {
              await customerService.remove(customer.id);
              setCustomers(current => current.filter(item => item.id !== customer.id));
            } catch {
              Alert.alert('Suppression impossible', "Ce client est peut-Ãªtre encore liÃ© Ã  une commande. Retirez d'abord les rÃ©fÃ©rences associÃ©es.");
            } finally {
              setDeletingId(null);
            }
          }
        },
      ],
    );
  };

  const filtered = customers.filter(c => {
    if (route.params?.focusId && c.id !== route.params.focusId) return false;
    const matchesQuery =
      !query ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone_number.includes(query) ||
      (c.email && c.email.toLowerCase().includes(query.toLowerCase()));

    if (!matchesQuery) return false;
    if (filterType === 'COMP') return c.is_company || c.customer_type === 'COMP';
    if (filterType === 'IND') return !c.is_company && c.customer_type === 'IND';
    return true;
  });

  const companyCount = customers.filter(c => c.is_company || c.customer_type === 'COMP').length;
  const individualCount = customers.filter(c => !c.is_company && c.customer_type === 'IND').length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Clients"
        onBack={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.navigate('GlobalSearch')}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <View style={styles.titleRow}>
          <View>
            <Text
              variant="headlineSmall"
              style={[styles.pageTitle, { color: theme.colors.onSurface }]}>
              Clients & Comptes
            </Text>
            <Text style={[styles.pageSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              {customers.length} partenaires enregistrés
            </Text>
          </View>

          <PermissionGate privilege="add_client">
            <Pressable
              onPress={() => navigation.navigate('CustomerForm', {})}
              style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}>
              <Icon source="plus" size={16} color="#051A11" />
              <Text style={styles.addBtnText}>Nouveau</Text>
            </Pressable>
          </PermissionGate>
        </View>

        <View style={styles.pillsRow}>
          <FilterMenuButton<FilterType>
            icon="filter-variant"
            accessibilityLabel="Filtrer les clients"
            value={filterType}
            options={[
              {label: `Tous (${customers.length})`, value: 'ALL'},
              {label: `Entreprises (${companyCount})`, value: 'COMP'},
              {label: `Particuliers (${individualCount})`, value: 'IND'},
            ]}
            onSelect={setFilterType}
          />
        </View>
      </View>

      {loading ? (
        <View style={{ padding: spacing.md }}>
          <SkeletonList count={6} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="account-group-outline"
          title="Aucun client trouvé"
          description={query ? 'Aucun rÃ©sultat ne correspond Ã  votre recherche.' : 'Ajoutez votre premier client.'}
          actionLabel="CrÃ©er un client"
          onAction={() => navigation.navigate('CustomerForm', {})}
        />
      ) : (
        <FlatList
          key={route.params?.focusId ? `search-${route.params.focusId}` : 'customers'}
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={filtered}
          keyExtractor={c => String(c.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={load}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({ item, index }) => {
            const isComp = item.is_company || item.customer_type === 'COMP';
            return (
              <SwipeableRow
                isFirst={index === 0}
                isLast={index === filtered.length - 1}
                onEdit={() => navigation.navigate('CustomerForm', { customerId: item.id })}
                onDelete={() => confirmDelete(item)}
                deleteTitle="Supprimer ce client ?"
                deleteMessage={`Voulez-vous supprimer le client "${item.name}" ?`}>
                <GmailListItem
                  avatar={{
                    icon: isComp ? 'domain' : 'account',
                    text: item.name,
                    backgroundColor: isComp
                      ? 'rgba(0, 210, 255, 0.15)'
                      : 'rgba(165, 94, 234, 0.15)',
                    color: isComp ? '#00D2FF' : '#A55EEA',
                  }}
                  title={item.name}
                  timeOrMeta={item.phone_number || ''}
                  subtitle={item.email || (item.address ? `Adresse: ${item.address}` : 'Partenaire client')}
                  snippet={item.ice ? `ICE: ${item.ice} Â· ${item.address || 'Standard'}` : (item.address || 'Client enregistrÃ©')}
                  badge={{
                    label: isComp ? 'ENTREPRISE' : 'PARTICULIER',
                    color: isComp ? '#00D2FF' : '#A55EEA',
                    backgroundColor: isComp
                      ? 'rgba(0, 210, 255, 0.14)'
                      : 'rgba(165, 94, 234, 0.14)',
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('customer', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('customer', item.id, item.name, item.email || ''),
                    accessibilityLabel: `Favori ${item.name}`,
                  }}
                  onPress={() => navigation.navigate('CustomerForm', { customerId: item.id })}
                />
              </SwipeableRow>
            );
          }}
        />
      )}
      <AppFAB
        privilege="add_client"
        onPress={() => navigation.navigate('CustomerForm', {})}
      />
      <ConfirmDeleteDialog visible={!!customerToDelete} title="Supprimer ce client ?" description="Cette action ne peut Ãªtre annulÃ©e. VÃ©rifiez que le client nâ€™est plus utilisÃ© dans une commande." loading={deletingId !== null} error={deleteError} onCancel={() => { if (!deletingId) setCustomerToDelete(null); }} onConfirm={deleteCustomer} />
      <FloatingBottomNav activeTab="More" visible={chromeVisible} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#6fc6e0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  addBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 12,
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    height: 46,
    marginBottom: spacing.sm,
  },
  searchInput: {
    fontSize: 13,
    minHeight: 0,
  },
  pillsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 0,
  },
  customerCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardInner: {
    padding: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 71, 87, 0.1)' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameCol: {
    flex: 1,
  },
  customerName: {
    fontWeight: '800',
    fontSize: 15,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  iceText: {
    fontSize: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '50%',
  },
  contactText: {
    fontSize: 12,
  },
});

