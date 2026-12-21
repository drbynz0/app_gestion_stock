import React, {useCallback, useState} from 'react';
import {notifyError, notifySuccess} from '@utils/notifications';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  ScrollView,
} from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Portal,
  Dialog,
  Switch,
  Button,
  FAB,
  TextInput,
  HelperText,
  Avatar,
  Icon,
} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {FloatingBottomNav, TabKey} from '@components/FloatingBottomNav';
import {sellerService} from '@api/services/sellerService';
import {User, SellerPrivileges} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {spacing, radii, shadows} from '@theme/theme';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = DrawerNavigationProp<DrawerParamList, 'Sellers'>;

const PRIVILEGE_GROUPS: {group: string; icon: string; keys: (keyof SellerPrivileges)[]}[] = [
  {
    group: 'Produits',
    icon: 'package-variant',
    keys: ['add_product', 'edit_product', 'delete_product'],
  },
  {
    group: 'Commandes',
    icon: 'clipboard-text-outline',
    keys: ['add_order', 'edit_order', 'delete_order'],
  },
  {
    group: 'Clients',
    icon: 'account-outline',
    keys: ['add_client', 'edit_client', 'delete_client'],
  },
  {
    group: 'Fournisseurs',
    icon: 'truck-outline',
    keys: ['add_supplier', 'edit_supplier', 'delete_supplier'],
  },
  {
    group: 'Catégories',
    icon: 'tag-outline',
    keys: ['add_category', 'edit_category', 'delete_category'],
  },
];

const PRIVILEGE_ACTION: Record<string, string> = {
  add: 'Ajouter',
  edit: 'Modifier',
  delete: 'Supprimer',
};

const SELLER_AVATAR_COLORS = [
  '#6fc6e0', '#00D2FF', '#A78BFA', '#FFA502', '#FF7F50', '#FB7185',
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SELLER_AVATAR_COLORS[Math.abs(hash) % SELLER_AVATAR_COLORS.length];
}

export function SellersScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [sellers, setSellers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<User | null>(null);
  const [sellerToDelete, setSellerToDelete] = useState<User | null>(null);
  const [editDialog, setEditDialog] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [createDialog, setCreateDialog] = useState(false);
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState<'SELLER' | 'ADMIN'>('SELLER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSellers(await sellerService.list());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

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

  const togglePrivilege = async (key: keyof SellerPrivileges) => {
    if (!selected?.privileges) return;
    const newValue = !selected.privileges[key];
    setSelected({...selected, privileges: {...selected.privileges, [key]: newValue}});
    try {
      await sellerService.updatePrivileges(selected.id, {[key]: newValue});
      notifySuccess('Permission mise à jour.');
    } catch {
      load();
    }
  };

  const handleCreateSeller = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Nom d'utilisateur et mot de passe requis.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await sellerService.create({
        username,
        email,
        first_name: firstName,
        last_name: lastName,
        password,
        user_type: userType,
      });
      setCreateDialog(false);
      setUsername(''); setEmail(''); setPassword(''); setFirstName(''); setLastName('');
      setUserType('SELLER');
      notifySuccess('Collaborateur créé avec succès !');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (seller: User) => {
    setEditFirstName(seller.first_name || '');
    setEditLastName(seller.last_name || '');
    setEditEmail(seller.email || '');
    setEditPhone(seller.phone || '');
    setEditDialog(true);
  };

  const handleEditSeller = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      await sellerService.update(selected.id, {
        first_name: editFirstName,
        last_name: editLastName,
        email: editEmail,
        phone: editPhone,
      });
      setEditDialog(false);
      setSelected(null);
      notifySuccess('Collaborateur modifié avec succès !');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de modifier ce membre.'));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = (seller: User) => {
    if (seller.is_primary_admin) {
      notifyError('Action impossible', 'L’administrateur principal créateur de l’entreprise ne peut pas être supprimé.');
      return;
    }
    setSellerToDelete(seller);
  };

  const deleteSeller = async () => {
    if (!sellerToDelete) return;
    setSubmitting(true);
    setError(null);
    try {
      await sellerService.remove(sellerToDelete.id);
      setSelected(null);
      setSellerToDelete(null);
      notifySuccess('Collaborateur supprimé avec succès !');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de supprimer ce membre.'));
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = sellers;

  const getSellerInitials = (seller: User) => {
    const full = `${seller.first_name} ${seller.last_name}`.trim();
    if (full) {
      const parts = full.split(' ');
      return parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : parts[0].charAt(0).toUpperCase();
    }
    return seller.username.charAt(0).toUpperCase();
  };

  const getSellerName = (seller: User) => {
    const full = `${seller.first_name} ${seller.last_name}`.trim();
    return full || seller.username;
  };

  const countPrivileges = (seller: User) => {
    if (!seller.privileges) return 0;
    return Object.values(seller.privileges).filter(Boolean).length;
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader onMenuPress={() => navigation.openDrawer()} />

      <View style={[styles.headerWrap, {backgroundColor: theme.colors.background}]}>
        <View>
          <Text variant="headlineSmall" style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
            Équipe & Permissions
          </Text>
          <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
            {sellers.length} membre{sellers.length !== 1 ? 's' : ''} d'équipe
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={4} />
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="account-multiple-outline"
          title="Aucun membre d'équipe"
          description="Ajoutez des comptes vendeurs pour votre équipe."
          actionLabel="Ajouter un membre"
          onAction={() => navigation.navigate('SellerForm' as never)}
        />
      ) : (
        <FlatList
          data={filtered}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} tintColor="#6fc6e0" colors={['#6fc6e0']} />
          }
          renderItem={({item}) => {
            const avatarColor = getAvatarColor(item.username);
            const initials = getSellerInitials(item);
            const name = getSellerName(item);
            const privCount = countPrivileges(item);
            return (
              <Pressable onPress={() => (navigation as any).navigate('SellerDetail', {sellerId: item.id})}>
                {({pressed}) => (
                  <Surface
                    style={[
                      styles.card,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: pressed ? avatarColor + '40' : theme.colors.outline,
                        opacity: pressed ? 0.9 : 1,
                      },
                    ]}
                    elevation={0}>
                    <View style={styles.cardContent}>
                      {/* Avatar */}
                      <View style={[styles.avatarWrap, {backgroundColor: avatarColor + '20', borderColor: avatarColor + '40'}]}>
                        <Text style={[styles.avatarText, {color: avatarColor}]}>{initials}</Text>
                      </View>

                      {/* Info */}
                      <View style={{flex: 1, marginLeft: 12}}>
                        <Text style={[styles.sellerName, {color: theme.colors.onSurface}]} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text style={[styles.sellerUsername, {color: theme.colors.onSurfaceVariant}]} numberOfLines={1}>
                          @{item.username}
                        </Text>
                        {item.email ? (
                          <Text style={[styles.sellerEmail, {color: theme.colors.onSurfaceVariant}]} numberOfLines={1}>
                            {item.email}
                          </Text>
                        ) : null}
                      </View>

                      {/* Privilege count / Role + arrow */}
                      <View style={{alignItems: 'flex-end'}}>
                        <View
                          style={[
                            styles.privCountBadge,
                            {
                              backgroundColor: item.is_primary_admin
                                ? 'rgba(0, 229, 153, 0.18)'
                                : item.user_type === 'ADMIN'
                                  ? 'rgba(0, 210, 255, 0.18)'
                                  : avatarColor + '18',
                              borderColor: item.is_primary_admin
                                ? 'rgba(0, 229, 153, 0.4)'
                                : item.user_type === 'ADMIN'
                                  ? 'rgba(0, 210, 255, 0.4)'
                                  : avatarColor + '30',
                            },
                          ]}>
                          <Text
                            style={[
                              styles.privCountText,
                              {
                                color: item.is_primary_admin
                                  ? '#6fc6e0'
                                  : item.user_type === 'ADMIN'
                                    ? '#00D2FF'
                                    : avatarColor,
                              },
                            ]}>
                            {item.is_primary_admin
                              ? 'Admin Principal'
                              : item.user_type === 'ADMIN'
                                ? 'Administrateur'
                                : `${privCount} droit${privCount !== 1 ? 's' : ''}`}
                          </Text>
                        </View>
                        <Icon source="chevron-right" size={18} color={theme.colors.onSurfaceVariant} />
                      </View>
                    </View>
                  </Surface>
                )}
              </Pressable>
            );
          }}
        />
      )}

      <FAB
        icon="account-plus"
        label="Ajouter"
        style={[styles.fab, {backgroundColor: theme.colors.primary}]}
        color="#051A11"
        onPress={() => navigation.navigate('SellerForm' as never)}
      />

      {/* Dialog Permissions */}
      <Portal>
        <Dialog
          visible={!!selected}
          onDismiss={() => setSelected(null)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={{fontWeight: '800'}}>
            Permissions — {selected?.username}
          </Dialog.Title>
          <Dialog.ScrollArea style={{maxHeight: 450}}>
            <ScrollView>
              {PRIVILEGE_GROUPS.map(group => (
                <View key={group.group} style={styles.privGroup}>
                  <View style={styles.privGroupHeader}>
                    <Icon source={group.icon} size={16} color="#6fc6e0" />
                    <Text style={[styles.privGroupTitle, {color: '#6fc6e0'}]}>
                      {group.group}
                    </Text>
                  </View>
                  {group.keys.map(key => {
                    const [action] = key.split('_');
                    const actionLabel = PRIVILEGE_ACTION[action] || action;
                    return (
                      <View key={key} style={[styles.privRow, {borderBottomColor: theme.colors.outline}]}>
                        <Text style={[styles.privLabel, {color: theme.colors.onSurface}]}>
                          {actionLabel}
                        </Text>
                        <Switch
                          value={!!selected?.privileges?.[key]}
                          onValueChange={() => togglePrivilege(key)}
                          color="#6fc6e0"
                        />
                      </View>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button textColor="#00D2FF" onPress={() => selected && openEdit(selected)}>Modifier</Button>
            <Button textColor="#FF4757" onPress={() => selected && confirmDelete(selected)}>Supprimer</Button>
            <Button onPress={() => setSelected(null)}>Fermer</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={editDialog}
          onDismiss={() => setEditDialog(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}> 
          <Dialog.Title style={{fontWeight: '800'}}>Modifier le membre</Dialog.Title>
          <Dialog.Content>
            <View style={styles.nameRow}>
              <TextInput mode="outlined" label="Prénom" value={editFirstName} onChangeText={setEditFirstName} style={[styles.dialogInput, {flex: 1}]} />
              <TextInput mode="outlined" label="Nom" value={editLastName} onChangeText={setEditLastName} style={[styles.dialogInput, {flex: 1}]} />
            </View>
            <TextInput mode="outlined" label="E-mail" value={editEmail} onChangeText={setEditEmail} keyboardType="email-address" autoCapitalize="none" style={styles.dialogInput} />
            <TextInput mode="outlined" label="Téléphone" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" style={styles.dialogInput} />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditDialog(false)}>Annuler</Button>
            <Button mode="contained" onPress={handleEditSeller} loading={submitting}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>

        {/* Dialog Création vendeur */}
        <Dialog
          visible={createDialog}
          onDismiss={() => setCreateDialog(false)}
          style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
          <Dialog.Title style={{fontWeight: '800'}}>Nouveau membre</Dialog.Title>
          <Dialog.Content>
            <View style={styles.nameRow}>
              <TextInput
                mode="outlined"
                label="Prénom"
                value={firstName}
                onChangeText={setFirstName}
                style={[styles.dialogInput, {flex: 1}]}
              />
              <TextInput
                mode="outlined"
                label="Nom"
                value={lastName}
                onChangeText={setLastName}
                style={[styles.dialogInput, {flex: 1}]}
              />
            </View>
            <TextInput
              mode="outlined"
              label="Nom d'utilisateur *"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              style={styles.dialogInput}
            />
            <TextInput
              mode="outlined"
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.dialogInput}
            />
            <TextInput
              mode="outlined"
              label="Mot de passe temporaire *"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.dialogInput}
            />

            {/* Rôle dans l'entreprise */}
            <Text style={{fontWeight: '700', fontSize: 12, color: theme.colors.onSurfaceVariant, marginTop: 4, marginBottom: 8}}>
              Rôle dans l'entreprise :
            </Text>
            <View style={[{flexDirection: 'row', marginBottom: 8}, {gap: 8} as any]}>
              <Pressable
                onPress={() => setUserType('SELLER')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  borderRadius: radii.md,
                  borderWidth: 1.5,
                  borderColor: userType === 'SELLER' ? '#6fc6e0' : theme.colors.outline,
                  backgroundColor: userType === 'SELLER' ? '#6fc6e01f' : 'transparent',
                  alignItems: 'center',
                }}>
                <Text style={{fontWeight: '700', fontSize: 12, color: userType === 'SELLER' ? '#6fc6e0' : theme.colors.onSurfaceVariant}}>
                  Vendeur
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setUserType('ADMIN')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  borderRadius: radii.md,
                  borderWidth: 1.5,
                  borderColor: userType === 'ADMIN' ? '#00D2FF' : theme.colors.outline,
                  backgroundColor: userType === 'ADMIN' ? 'rgba(0, 210, 255, 0.12)' : 'transparent',
                  alignItems: 'center',
                }}>
                <Text style={{fontWeight: '700', fontSize: 12, color: userType === 'ADMIN' ? '#00D2FF' : theme.colors.onSurfaceVariant}}>
                  Administrateur
                </Text>
              </Pressable>
            </View>

            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCreateDialog(false)}>Annuler</Button>
            <Button mode="contained" onPress={handleCreateSeller} loading={submitting}>
              Créer
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <FloatingBottomNav activeTab="Dashboard" onTabPress={handleTabPress} visible={chromeVisible} />
      <ConfirmDeleteDialog visible={!!sellerToDelete} title="Supprimer ce membre ?" description={sellerToDelete ? `Le compte « ${getSellerName(sellerToDelete)} » sera supprimé. Cette action est irréversible.` : ''} loading={submitting} error={error} onCancel={() => { if (!submitting) setSellerToDelete(null); }} onConfirm={deleteSeller} />
    </View>
  );
}

const styles = StyleSheet.create<any>({
  root: {flex: 1},
  headerWrap: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {opacity: 0.6, fontSize: 12, marginTop: 2},
  searchWrap: {paddingHorizontal: spacing.md, paddingBottom: spacing.sm},
  searchbar: {borderRadius: radii.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)'},
  list: {padding: spacing.md, paddingBottom: 120, gap: spacing.sm},
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  cardContent: {flexDirection: 'row', alignItems: 'center'},
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {fontWeight: '800', fontSize: 18},
  sellerName: {fontWeight: '800', fontSize: 15},
  sellerUsername: {fontSize: 12, marginTop: 1},
  sellerEmail: {fontSize: 11, marginTop: 1, opacity: 0.7},
  privCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: 4,
  },
  privCountText: {fontSize: 11, fontWeight: '700'},
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
  },
  dialog: {borderRadius: radii.xl},
  privGroup: {marginBottom: spacing.md},
  privGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xs,
    marginBottom: 4,
  },
  privGroupTitle: {fontWeight: '800', fontSize: 13, letterSpacing: 0.3},
  privRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
  },
  privLabel: {flex: 1, fontSize: 14},
  dialogInput: {marginBottom: spacing.sm},
  nameRow: {flexDirection: 'row', gap: 8},
});
