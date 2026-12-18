/**
 * DiscountListScreen.styles.ts
 * Design de la liste des promotions actives.
 */
import {StyleSheet} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── En-tête ───────────────────────────────────────────────
  headerWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    opacity: 0.6,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  addBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 13,
  },

  // ── Barre de recherche ────────────────────────────────────
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },

  // ── Liste ─────────────────────────────────────────────────
  listContent: {
    padding: spacing.md,
    paddingBottom: 120,
    gap: spacing.sm,
  },

  // ── Carte promotion ───────────────────────────────────────
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  tagText: {
    color: '#FFA502',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  discountBadge: {
    backgroundColor: 'rgba(255, 71, 87, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 71, 87, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  discountBadgeText: {
    color: '#FF4757',
    fontWeight: '900',
    fontSize: 12,
  },
  productName: {
    fontWeight: '800',
    fontSize: 15,
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },

  // ── Ligne de prix ─────────────────────────────────────────
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  priceRowLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  promoPrice: {
    fontWeight: '900',
    fontSize: 18,
    color: '#6fc6e0',
  },
  normalPrice: {
    textDecorationLine: 'line-through',
    fontSize: 13,
  },

  // ── Action pill ───────────────────────────────────────────
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(100, 116, 139, 0.20)',
  },
  actionPillText: {
    fontWeight: '700',
    fontSize: 12,
    color: '#6fc6e0',
  },
});
