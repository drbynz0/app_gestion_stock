import React, {useCallback, useState} from 'react';
import {View, StyleSheet, FlatList, Pressable, RefreshControl} from 'react-native';
import {Text, Icon, useTheme, Surface} from 'react-native-paper';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {CompositeNavigationProp} from '@react-navigation/native';
import {DeliveryNotesStackParamList, DrawerParamList} from '@app-types/navigation';
import {ModernHeader} from '@components/ModernHeader';
import {EmptyState} from '@components/EmptyState';
import {SkeletonList} from '@components/SkeletonLoader';
import {PermissionGate} from '@components/PermissionGate';
import {SwipeableRow} from '@components/SwipeableRow';
import {GmailListItem} from '@components/GmailListItem';
import {deliveryNoteService} from '@api/services/deliveryNoteService';
import {DeliveryNote} from '@app-types/models';
import {spacing, radii, shadows} from '@theme/theme';
import {format} from 'date-fns';
import {useWatched} from '@hooks/useWatched';
import {FloatingBottomNav} from '@components/FloatingBottomNav';
import {useScrollVisibility} from '@hooks/useScrollVisibility';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<DeliveryNotesStackParamList, 'DeliveryNoteList'>,
  DrawerNavigationProp<DrawerParamList>
>;

export function DeliveryNoteListScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const {visible: chromeVisible, onScroll} = useScrollVisibility();
  const [notes, setNotes] = useState<DeliveryNote[]>([]);
  const [loading, setLoading] = useState(true);
  const {isWatching, toggle: toggleWatch} = useWatched();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await deliveryNoteService.list();
      setNotes(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ModernHeader
        onMenuPress={() => navigation.getParent<DrawerNavigationProp<DrawerParamList>>()?.openDrawer()}
      />

      <View style={[styles.headerSection, {backgroundColor: theme.colors.background}]}>
        <View style={styles.titleRow}>
          <View>
            <Text
              variant="headlineSmall"
              style={[styles.pageTitle, {color: theme.colors.onSurface}]}>
              Bons de Livraison
            </Text>
            <Text style={[styles.pageSubtitle, {color: theme.colors.onSurfaceVariant}]}>
              {notes.length} documents d'expédition émis
            </Text>
          </View>

          <PermissionGate privilege="add_order">
            <Pressable
              onPress={() => navigation.navigate('DeliveryNoteForm', {})}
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
      ) : notes.length === 0 ? (
        <EmptyState
          icon="file-delivery-outline"
          title="Aucun bon de livraison"
          description="Les bons de livraison générés pour vos clients s'afficheront ici."
          actionLabel="Créer un bon de livraison"
          onAction={() => navigation.navigate('DeliveryNoteForm', {})}
        />
      ) : (
        <FlatList
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={notes}
          keyExtractor={n => String(n.id)}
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
            const formattedDate = item.date
              ? format(new Date(item.date), 'dd/MM/yyyy')
              : 'N/A';
            return (
              <SwipeableRow
                isFirst={index === 0}
                isLast={index === notes.length - 1}
                editLabel="Consulter"
                onEdit={() => navigation.navigate('DeliveryNoteDetail', {noteId: item.id})}
                onDelete={() => {}}
                deleteTitle="Supprimer le bon"
                deleteMessage="Les bons de livraison sont des pièces comptables archivées.">
                <GmailListItem
                  avatar={{
                    icon: 'truck-delivery-outline',
                    text: item.client_name || item.note_number,
                    backgroundColor: 'rgba(0, 210, 255, 0.16)',
                    color: '#00D2FF',
                  }}
                  title={`BL #${item.note_number}`}
                  timeOrMeta={formattedDate}
                  hasDot={true}
                  dotColor="#00D2FF"
                  subtitle={`Client: ${item.client_name} · CMD: #${item.order_num}`}
                  snippet={`${item.items?.length || 1} référence(s) expédiée(s) · Livraison validée`}
                  badge={{
                    label: 'LIVRÉ',
                    color: '#00D2FF',
                    backgroundColor: 'rgba(0, 210, 255, 0.14)',
                  }}
                  badge2={{
                    label: `CMD #${item.order_num}`,
                    color: '#6fc6e0',
                    backgroundColor: '#6fc6e01f',
                  }}
                  rightAction={{
                    icon: 'star-outline',
                    activeIcon: 'star',
                    active: isWatching('delivery_note', item.id),
                    activeColor: '#F59E0B',
                    onPress: () => toggleWatch('delivery_note', item.id, `BL ${item.note_number}`, item.client_name || ''),
                    accessibilityLabel: `Favori BL ${item.note_number}`,
                  }}
                  onPress={() => navigation.navigate('DeliveryNoteDetail', {noteId: item.id})}
                />
              </SwipeableRow>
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
  headerSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 0,
  },
  noteCard: {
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
  noteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.25)',
  },
  noteNumber: {
    color: '#00D2FF',
    fontWeight: '800',
    fontSize: 12,
  },
  orderRefPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  orderRefText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    marginBottom: spacing.md,
  },
  clientName: {
    fontWeight: '800',
    fontSize: 16,
  },
  dateText: {
    fontSize: 12,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  itemsCount: {
    fontSize: 12,
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailBtnText: {
    color: '#6fc6e0',
    fontWeight: '700',
    fontSize: 12,
  },
});
