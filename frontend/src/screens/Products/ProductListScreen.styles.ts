/**
 * ProductListScreen.styles.ts
 * Design de la liste catalogue des articles.
 */
import {StyleSheet} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── En-tête + bouton créer ────────────────────────────────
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
    fontWeight: '800',
    fontSize: 13,
    color: '#051A11',
  },

  // ── Barre recherche ───────────────────────────────────────
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchbar: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  scanBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Filtres catégories ────────────────────────────────────
  filterList: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  filterChip: {
    marginRight: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },

  // ── Liste ─────────────────────────────────────────────────
  listContent: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: 0,
  },

  // ── Carte produit ─────────────────────────────────────────
  card: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.card,
  },
  cardImage: {
    width: 88,
    height: 88,
  },
  cardImagePlaceholder: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  cardName: {
    fontWeight: '800',
    fontSize: 14,
    flex: 1,
    lineHeight: 19,
  },
  cardCode: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPrice: {
    fontWeight: '900',
    fontSize: 16,
  },
  cardPromoPrice: {
    fontWeight: '900',
    fontSize: 16,
  },
  cardNormalPrice: {
    textDecorationLine: 'line-through',
    fontSize: 12,
    marginLeft: 4,
  },
  cardStockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  cardStockText: {
    fontWeight: '800',
    fontSize: 11,
  },

  // ── Badges promo / catégorie ──────────────────────────────
  promoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.xs,
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  promoBadgeText: {
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 0.3,
  },
});
