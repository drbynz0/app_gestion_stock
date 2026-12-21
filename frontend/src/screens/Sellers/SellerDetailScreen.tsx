import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Button, Icon, Surface, Switch, Text, useTheme} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {SellersStackParamList} from '@app-types/navigation';
import {SellerPrivileges, User} from '@app-types/models';
import {sellerService} from '@api/services/sellerService';
import {ErrorState} from '@components/ErrorState';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';
import {LoadingScreen} from '@components/LoadingScreen';
import {ModernHeader} from '@components/ModernHeader';
import {radii, spacing} from '@theme/theme';
import {notifySuccess} from '@utils/notifications';

type Route = RouteProp<SellersStackParamList, 'SellerDetail'>;
type Nav = NativeStackNavigationProp<SellersStackParamList, 'SellerDetail'>;

const GROUPS: {title: string; icon: string; permissions: (keyof SellerPrivileges)[]}[] = [
  {title: 'Catalogue', icon: 'package-variant', permissions: ['add_product', 'edit_product', 'delete_product', 'add_category', 'edit_category', 'delete_category']},
  {title: 'Relations commerciales', icon: 'account-group-outline', permissions: ['add_client', 'edit_client', 'delete_client', 'add_supplier', 'edit_supplier', 'delete_supplier']},
  {title: 'Commandes', icon: 'clipboard-text-outline', permissions: ['add_order', 'edit_order', 'delete_order']},
];

const LABEL: Record<string, string> = {add: 'Créer', edit: 'Modifier', delete: 'Supprimer'};
const permissionLabel = (key: string) => `${LABEL[key.split('_')[0]]} ${key.includes('product') ? 'les produits' : key.includes('category') ? 'les catégories' : key.includes('client') ? 'les clients' : key.includes('supplier') ? 'les fournisseurs' : 'les commandes'}`;

export function SellerDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const theme = useTheme();
  const [member, setMember] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [savingKey, setSavingKey] = useState<keyof SellerPrivileges | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setMember((await sellerService.list()).find(item => item.id === route.params.sellerId) || null);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [route.params.sellerId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggle = async (key: keyof SellerPrivileges) => {
    if (!member || savingKey || member.user_type === 'ADMIN') return;
    const privileges = {...(member.privileges || ({} as SellerPrivileges)), [key]: !member.privileges?.[key]};
    setMember({...member, privileges});
    setSavingKey(key);
    try {
      await sellerService.updatePrivileges(member.id, {[key]: privileges[key]});
      notifySuccess('Permission mise à jour.');
    } catch {
      await load();
    } finally {
      setSavingKey(null);
    }
  };

  const remove = async () => {
    if (!member) return;
    if (member.is_primary_admin) {
      setDeleteError("L'administrateur principal créateur ne peut pas être supprimé de l'équipe.");
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await sellerService.remove(member.id);
      notifySuccess('Collaborateur supprimé avec succès !');
      navigation.goBack();
    } catch {
      setDeleteError('Ce membre ne peut pas être supprimé pour le moment.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement du membre..." />;
  if (error || !member) return <ErrorState onRetry={load} />;

  const name = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
  const initials = name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();
  const isPrimary = !!member.is_primary_admin;
  const isAdmin = member.user_type === 'ADMIN';

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader showBack onBack={() => route.params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()} title="Fiche collaborateur" />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Identité */}
        <Surface style={[styles.identity, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
          <View style={[styles.avatar, isPrimary && styles.avatarPrimary]}>
            <Text style={[styles.avatarText, isPrimary && {color: '#6fc6e0'}]}>{initials}</Text>
          </View>
          <View style={{flex: 1}}>
          <Text variant="headlineSmall" style={[styles.name, {color: theme.colors.onSurface}]}>
              {name}
            </Text>
            <Text style={{color: theme.colors.onSurfaceVariant}}>@{member.username}</Text>
            
            {/* Rôle Badge */}
            <View
              style={[
                styles.roleBadge,
                {
                  backgroundColor: isPrimary
                    ? '#6fc6e01f'
                    : isAdmin
                      ? 'rgba(0, 210, 255, 0.12)'
                      : 'rgba(255, 165, 2, 0.12)',
                  borderColor: isPrimary
                    ? 'rgba(0, 229, 153, 0.3)'
                    : isAdmin
                      ? 'rgba(0, 210, 255, 0.3)'
                      : 'rgba(255, 165, 2, 0.3)',
                },
              ]}>
              <Icon
                source={isPrimary ? 'shield-crown' : isAdmin ? 'shield-account' : 'account-tie-outline'}
                size={14}
                color={isPrimary ? '#6fc6e0' : isAdmin ? '#00D2FF' : '#FFA502'}
              />
              <Text
                style={[
                  styles.roleText,
                  {color: isPrimary ? '#6fc6e0' : isAdmin ? '#00D2FF' : '#FFA502'},
                ]}>
                {isPrimary ? 'ADMIN PRINCIPAL (CRÉATEUR)' : isAdmin ? 'ADMINISTRATEUR' : 'VENDEUR'}
              </Text>
            </View>

            <Text style={{color: theme.colors.onSurfaceVariant, marginTop: 6, fontSize: 12}}>
              {member.email || 'Email non renseigné'} · {member.phone || 'Tél non renseigné'}
            </Text>
          </View>
        </Surface>

        {/* Droits & Permissions */}
        <View style={styles.sectionHeading}>
          <View>
            <Text variant="titleLarge" style={styles.sectionTitle}>
              Accès & Permissions
            </Text>
            <Text style={{color: theme.colors.onSurfaceVariant}}>
              {isAdmin
                ? 'Tous les droits opérationnels accordés'
                : 'Permissions modulables assignées'}
            </Text>
          </View>
          <Icon source="shield-check-outline" color="#6fc6e0" size={28} />
        </View>

        {isAdmin ? (
          <Surface style={[styles.adminNoticeCard, {backgroundColor: 'rgba(0, 229, 153, 0.06)', borderColor: 'rgba(0, 229, 153, 0.2)'}]} elevation={0}>
            <Icon source="check-decagram" color="#6fc6e0" size={22} />
            <View style={{flex: 1}}>
              <Text style={{color: '#6fc6e0', fontWeight: '800', fontSize: 13}}>
                Accès Administrateur Complet
              </Text>
              <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12, marginTop: 2, lineHeight: 16}}>
                {isPrimary
                  ? "Créateur et propriétaire de l'entreprise. Possède l'intégralité des permissions, gère l'équipe et peut modifier ou supprimer l'entreprise dans les paramètres."
                  : "Cet administrateur dispose de toutes les permissions opérationnelles (stock, commandes, clients, factures, promotions). Seules la modification et la suppression de l'entreprise sont réservées au créateur."}
              </Text>
            </View>
          </Surface>
        ) : (
          GROUPS.map(group => (
            <Surface
              key={group.title}
              style={[styles.group, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
              elevation={0}>
              <View style={styles.groupTitle}>
                <Icon source={group.icon} color="#6fc6e0" size={19} />
                <Text variant="titleMedium" style={{fontWeight: '800'}}>
                  {group.title}
                </Text>
              </View>
              {group.permissions.map(key => (
                <View key={key} style={[styles.permission, {borderTopColor: theme.colors.outlineVariant}]}>
                  <Text style={{flex: 1, color: theme.colors.onSurface}}>{permissionLabel(key)}</Text>
                  <Switch
                    value={!!member.privileges?.[key]}
                    disabled={savingKey !== null}
                    onValueChange={() => toggle(key)}
                    color="#6fc6e0"
                  />
                </View>
              ))}
            </Surface>
          ))
        )}

        <Button
          mode="contained"
          icon="account-edit-outline"
          buttonColor="#6fc6e0"
          textColor="#051A11"
          onPress={() => navigation.navigate('SellerForm', {sellerId: member.id})}
          style={{marginTop: spacing.md}}
          contentStyle={styles.action}>
          Modifier les informations
        </Button>

        {!isPrimary && (
          <Button
            mode="outlined"
            icon="trash-can-outline"
            textColor="#FF4757"
            style={styles.delete}
            onPress={() => {
              setDeleteError(null);
              setConfirmingDelete(true);
            }}
            contentStyle={styles.action}>
            Supprimer ce membre
          </Button>
        )}
      </ScrollView>

      <ConfirmDeleteDialog
        visible={confirmingDelete}
        title="Supprimer ce collaborateur ?"
        description={`Le compte @${member.username} sera définitivement retiré de votre équipe.`}
        loading={deleting}
        error={deleteError}
        onCancel={() => {
          if (!deleting) setConfirmingDelete(false);
        }}
        onConfirm={remove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  content: {padding: spacing.md, paddingBottom: spacing.xl},
  identity: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 210, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.3)',
  },
  avatarPrimary: {
    backgroundColor: 'rgba(0, 229, 153, 0.14)',
    borderColor: 'rgba(0, 229, 153, 0.4)',
  },
  avatarText: {color: '#00D2FF', fontSize: 22, fontWeight: '900'},
  name: {fontWeight: '900'},
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: 4,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {fontWeight: '900'},
  adminNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  group: {borderRadius: radii.lg, borderWidth: 1, overflow: 'hidden', marginBottom: spacing.sm},
  groupTitle: {flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md},
  permission: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  action: {minHeight: 50},
  delete: {borderColor: 'rgba(255, 71, 87, 0.45)', marginTop: spacing.sm},
});
