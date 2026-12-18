/**
 * InternalOrderListScreen.styles.ts
 * Design de la liste des commandes internes.
 */
import {StyleSheet} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {flex: 1},

  // ── En-tête ───────────────────────────────────────────────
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
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {fontSize: 12, marginTop: 2},
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  addBtnText: {fontWeight: '800', fontSize: 12},

  // ── Recherche + filtres ───────────────────────────────────
  searchbar: {borderRadius: radii.md, borderWidth: 1, height: 46, marginBottom: spacing.sm},
  pillsRow: {flexDirection: 'row', gap: 8, marginBottom: spacing.sm},
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  pillActive: {
    backgroundColor: '#6fc6e01f',
    borderColor: 'rgba(0, 229, 153, 0.3)',
  },
  pillText: {color: 'rgba(255, 255, 255, 0.5)', fontSize: 12, fontWeight: '600'},
  pillTextActive: {color: '#6fc6e0', fontWeight: '700'},

  // ── Liste ─────────────────────────────────────────────────
  listContent: {padding: spacing.md, paddingBottom: 40, gap: 10},

  // ── Carte commande ────────────────────────────────────────
  orderCard: {
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  orderNumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 255, 0.2)',
  },
  orderNum: {color: '#00D2FF', fontWeight: '800', fontSize: 12},
  typeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  typeBadgeText: {color: 'rgba(255, 255, 255, 0.5)', fontSize: 9, fontWeight: '800', letterSpacing: 0.5},
  cardBody: {marginBottom: spacing.md},
  clientName: {fontWeight: '800', fontSize: 16},
  orderDate: {fontSize: 12, marginTop: 2, opacity: 0.4},
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  totalBlock: {gap: 2},
  totalLabel: {fontSize: 9, fontWeight: '800', letterSpacing: 0.8, opacity: 0.35},
  totalValue: {color: '#6fc6e0', fontSize: 17, fontWeight: '900'},
  detailBtn: {flexDirection: 'row', alignItems: 'center', gap: 2},
  detailBtnText: {color: '#6fc6e0', fontWeight: '700', fontSize: 12},
});
