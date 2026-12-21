import React, {useCallback, useEffect, useState} from 'react';
import {notifySuccess} from '@utils/notifications';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';
import {View, StyleSheet, FlatList, Pressable, RefreshControl, Linking} from 'react-native';
import {Text, Icon, useTheme, Surface} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {SuppliersStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {PermissionGate} from '@components/PermissionGate';
import {AppFAB} from '@components/AppFAB';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {supplierService} from '@api/services/supplierService';
import {Supplier} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {haptics} from '@utils/haptics';
import {useWatched} from '@hooks/useWatched';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<SuppliersStackParamList, 'SupplierList'>,
  DrawerNavigationProp<DrawerParamList>
>;

export function SupplierListScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<SuppliersStackParamList, 'SupplierList'>>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const {isWatching, toggle: toggleWatch} = useWatched();
  const [query, setQuery] = useState(route.params?.searchQuery || '');
  useEffect(() => { if (route.params?.searchQuery) setQuery(route.params.searchQuery); }, [route.params?.searchQuery]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await supplierService.list();
      setSuppliers(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (supplier: Supplier) => {
    setDeleteError(null);
    setSupplierToDelete(supplier);
  };

  const deleteSupplier = async () => {
    if (!supplierToDelete) return;
    setDeletingId(supplierToDelete.id);
    setDeleteError(null);
    try {
      await supplierService.remove(supplierToDelete.id);
      setSuppliers(current => current.filter(item => item.id !== supplierToDelete.id));
      setSupplierToDelete(null);
      notifySuccess('Fournisseur supprimé avec succès !');
    } catch {
      setDeleteError('Ce fournisseur est peut-être encore lié à une commande. Vérifiez les références puis réessayez.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = suppliers.filter(
    s =>
      (!route.params?.focusId || s.id === route.params.focusId) &&
      (s.name_ent.toLowerCase().includes(query.toLowerCase()) ||
        s.name_respo.toLowerCase().includes(query.toLowerCase()) ||
        s.phone.includes(query) ||
        (s.email && s.email.toLowerCase().includes(query.toLowerCase()))),
  );

  const isDark = theme.dark;

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
        showBack={Boolean(route.params?.fromSearch)}
        title="Fournisseurs"
        onBack={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.navigate('GlobalSearch')}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <View style={styles.titleRow}>
          <View>
            <Text
              variant="headlineSmall"
              style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
              Fournisseurs
            </Text>
            <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
              {suppliers.length} partenaires d'approvisionnement
            </Text>
          </View>

          <PermissionGate privilege="add_supplier">
            <Pressable
              onPress={() => navigation.navigate('SupplierForm', {})}
              style={({pressed}) => [styles.addBtn, pressed && {opacity: 0.85}]}>
              <Icon source="plus" size={16} color="#051A11" />
              <Text style={styles.addBtnText}>Nouveau</Text>
            </Pressable>
          </PermissionGate>
        </View>

      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={6} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="truck-fast-outline"
          title="Aucun fournisseur trouvÃ©"
          description={query ? 'Aucun rÃ©sultat ne correspond Ã  votre recherche.' : 'Ajoutez votre premier fournisseur.'}
          actionLabel="CrÃ©er un fournisseur"
          onAction={() => navigation.navigate('SupplierForm', {})}
        />
      ) : (
        <FlatList
          key={route.params?.focusId ? `search-${route.params.focusId}` : 'suppliers'}
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={filtered}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={load}
              tintColor="#6fc6e0"
              colors={['#6fc6e0']}
            />
          }
          renderItem={({item, index}) => (
            <SwipeableRow
              isFirst={index === 0}
              isLast={index === filtered.length - 1}
              onEdit={() => navigation.navigate('SupplierForm', {supplierId: item.id})}
              onDelete={() => confirmDelete(item)}
              confirmBeforeDelete={false}
              deleteTitle="Supprimer ce fournisseur ?"
              deleteMessage={`Voulez-vous supprimer le fournisseur "${item.name_ent}" ?`}>
              <GmailListItem
                avatar={{
                  icon: 'truck-outline',
                  text: item.name_ent,
                  backgroundColor: 'rgba(165, 94, 234, 0.16)',
                  color: '#A55EEA',
                }}
                title={item.name_ent}
                timeOrMeta={item.phone || ''}
                subtitle={`Resp: ${item.name_respo || 'Non spÃ©cifiÃ©'}`}
                snippet={item.email ? `${item.email} Â· ICE: ${item.ice || 'N/A'}` : (item.ice ? `ICE: ${item.ice}` : 'Partenaire fournisseur')}
                badge={{
                  label: 'FOURNISSEUR',
                  color: '#A55EEA',
                  backgroundColor: 'rgba(165, 94, 234, 0.14)',
                }}
                badge2={
                  item.ice
                    ? {
                        label: `ICE: ${item.ice}`,
                        color: '#00D2FF',
                        backgroundColor: 'rgba(0, 210, 255, 0.12)',
                      }
                    : undefined
                }
                rightAction={{
                  icon: 'star-outline',
                  activeIcon: 'star',
                  active: isWatching('supplier', item.id),
                  activeColor: '#F59E0B',
                  onPress: () => toggleWatch('supplier', item.id, item.name_ent, item.email || ''),
                  accessibilityLabel: `Favori ${item.name_ent}`,
                }}
                onPress={() => navigation.navigate('SupplierForm', {supplierId: item.id})}
              />
            </SwipeableRow>
          )}
        />
      )}

      <AppFAB
        privilege="add_supplier"
        onPress={() => navigation.navigate('SupplierForm', {})}
      />
      <FloatingBottomNav activeTab="More" visible={chromeVisible} />
      <ConfirmDeleteDialog visible={!!supplierToDelete} title="Supprimer ce fournisseur ?" description="Vérifiez que ce fournisseur n’est plus lié à une commande." loading={deletingId !== null} error={deleteError} onCancel={() => { if (!deletingId) setSupplierToDelete(null); }} onConfirm={deleteSupplier} />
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
  },
  searchInput: {
    fontSize: 13,
    minHeight: 0,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 0,
  },
  supplierCard: {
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
  cardActions: {flexDirection: 'row', alignItems: 'center', gap: 8},
  deleteButton: {width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 71, 87, 0.1)'},
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(165, 94, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameCol: {
    flex: 1,
  },
  supplierName: {
    fontWeight: '800',
    fontSize: 15,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  respoText: {
    fontSize: 12,
  },
  icePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  icePillText: {
    color: '#A55EEA',
    fontSize: 10,
    fontWeight: '700',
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

