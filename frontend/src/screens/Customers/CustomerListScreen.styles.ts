/**
 * CustomerListScreen.styles.ts
 * Design de la liste des clients.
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

  // ── Recherche ─────────────────────────────────────────────
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    height: 46,
    marginBottom: spacing.sm,
  },
  searchInput: {fontSize: 13, minHeight: 0},

  // ── Filtres type ──────────────────────────────────────────
  pillsRow: {flexDirection: 'row', gap: 8},
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pillText: {fontSize: 12, fontWeight: '600'},
  pillTextActive: {fontWeight: '700'},

  // ── Liste ─────────────────────────────────────────────────
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: 10,
  },

  // ── Carte client ──────────────────────────────────────────
  customerCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardInner: {padding: spacing.md},
  cardTop: {flexDirection: 'row', alignItems: 'center', gap: 12},
  cardActions: {flexDirection: 'row', alignItems: 'center', gap: 8},
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameCol: {flex: 1},
  customerName: {fontWeight: '800', fontSize: 15},
  badgeRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3},
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  typeBadgeText: {fontSize: 9, fontWeight: '800', letterSpacing: 0.5},
  iceText: {fontSize: 10},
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
  contactText: {fontSize: 12},
});
