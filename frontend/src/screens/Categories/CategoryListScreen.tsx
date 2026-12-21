import React, {useCallback, useState} from 'react';
import {notifySuccess} from '@utils/notifications';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';
import {View, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ProductsStackParamList} from '@app-types/navigation';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {PermissionGate} from '@components/PermissionGate';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {categoryService} from '@api/services/productService';
import {Category} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {s} from './CategoryListScreen.styles';

type Nav = NativeStackNavigationProp<ProductsStackParamList, 'CategoryList'>;

const categoryColors = [
  {bg: '#6fc6e01f', border: '#6fc6e040', color: '#6fc6e0', icon: 'shape-outline'},
  {bg: 'rgba(0, 210, 255, 0.12)', border: 'rgba(0, 210, 255, 0.25)', color: '#00D2FF', icon: 'tag-multiple-outline'},
  {bg: 'rgba(165, 94, 234, 0.14)', border: 'rgba(165, 94, 234, 0.3)', color: '#A55EEA', icon: 'package-variant-closed'},
  {bg: 'rgba(255, 165, 2, 0.12)', border: 'rgba(255, 165, 2, 0.25)', color: '#FFA502', icon: 'layers-triple-outline'},
  {bg: 'rgba(255, 71, 87, 0.12)', border: 'rgba(255, 71, 87, 0.25)', color: '#FF4757', icon: 'cube-scan'},
];

export function CategoryListScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<ProductsStackParamList, 'CategoryList'>>();
  const theme = useTheme();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const visibleCategories = route.params?.focusId
    ? categories.filter(item => item.id === route.params?.focusId)
    : route.params?.searchQuery
      ? categories.filter(item => item.name.toLocaleLowerCase().includes(route.params!.searchQuery!.toLocaleLowerCase()))
      : categories;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await categoryService.list();
      setCategories(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (category: Category) => {
    setDeleteError(null);
    setCategoryToDelete(category);
  };

  const deleteCategory = async () => {
    if (!categoryToDelete) return;
    setDeletingId(categoryToDelete.id);
    setDeleteError(null);
    try {
      await categoryService.remove(categoryToDelete.id);
      setCategories(current => current.filter(item => item.id !== categoryToDelete.id));
      setCategoryToDelete(null);
      notifySuccess('Catégorie supprimée avec succès !');
    } catch {
      setDeleteError('Cette catégorie est peut-être encore utilisée par un ou plusieurs produits.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* Top Navbar */}
      <View style={[styles.topNav, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => route.params?.fromSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()}
          style={({pressed}) => [styles.navCircleBtn, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>

        <View style={styles.titleWrap}>
          <Text style={[styles.navTitle, {color: theme.colors.onSurface}]}>Catégories</Text>
          <Text style={[styles.navSubtitle, {color: theme.colors.onSurfaceVariant}]}>{route.params?.searchQuery ? `Résultat recherché : ${route.params.searchQuery}` : `${categories.length} familles d'articles`}</Text>
        </View>

        <PermissionGate privilege="add_category">
          <Pressable
            onPress={() => navigation.navigate('CategoryForm', {})}
            style={({pressed}) => [styles.addBtnPill, {backgroundColor: theme.colors.primary}, pressed && {opacity: 0.85}]}>
            <Icon source="plus" size={16} color={theme.colors.onPrimary} />
            <Text style={[styles.addBtnText, {color: theme.colors.onPrimary}]}>Nouveau</Text>
          </Pressable>
        </PermissionGate>
      </View>

      {loading ? (
        <View style={{padding: spacing.md}}>
          <SkeletonList count={6} />
        </View>
      ) : visibleCategories.length === 0 ? (
        <EmptyState
          icon="shape-outline"
          title="Aucune catégorie répertoriée"
          description="Créez votre première catégorie pour organiser votre catalogue de produits."
          actionLabel="Créer une catégorie"
          onAction={() => navigation.navigate('CategoryForm', {})}
        />
      ) : (
        <FlatList
          key={route.params?.focusId ? `search-${route.params.focusId}` : 'categories'}
          data={visibleCategories}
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
          renderItem={({item, index}) => {
            const palette = categoryColors[index % categoryColors.length];
            return (
      <SwipeableRow
                isFirst={index === 0}
                isLast={index === visibleCategories.length - 1}
                onEdit={() => navigation.navigate('CategoryForm', {categoryId: item.id})}
                onDelete={() => confirmDelete(item)}
                confirmBeforeDelete={false}
                deleteTitle="Supprimer la catégorie"
                deleteMessage={`Voulez-vous supprimer la catégorie "${item.name}" ?`}>
                <GmailListItem
                  avatar={{
                    icon: palette.icon,
                    backgroundColor: palette.bg,
                    color: palette.color,
                  }}
                  title={item.name}
                  timeOrMeta="Catégorie"
                  hasDot={false}
                  subtitle={item.description || 'Famille de produits catalogue'}
                  snippet={`Identifiant: ${item.id} · Gestion des rayons`}
                  badge={{
                    label: 'CATÉGORIE',
                    color: palette.color,
                    backgroundColor: palette.bg,
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    activeColor: '#F59E0B',
                    accessibilityLabel: `Favori ${item.name}`,
                  }}
                  onPress={() => navigation.navigate('CategoryForm', {categoryId: item.id})}
                />
              </SwipeableRow>
            );
          }}
        />
      )}
      <ConfirmDeleteDialog visible={!!categoryToDelete} title="Supprimer cette catégorie ?" description={categoryToDelete ? `La catégorie « ${categoryToDelete.name} » sera supprimée.` : ''} loading={deletingId !== null} error={deleteError} onCancel={() => { if (!deletingId) setCategoryToDelete(null); }} onConfirm={deleteCategory} />
    </View>
  );
}

const styles = s;
