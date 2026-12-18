/**
 * ProductDetailScreen.styles.ts
 * Design de la page de détail d'un article.
 */
import { StyleSheet, Platform } from 'react-native';
import { spacing, radii, shadows } from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── Top nav ───────────────────────────────────────────────
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 12 : 48,
    paddingBottom: spacing.sm,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  editPillText: {
    fontWeight: '800',
    fontSize: 13,
  },

  // ── Hero image ────────────────────────────────────────────
  heroImage: {
    width: '100%',
    height: 260,
  },
  heroGradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  heroPlaceholder: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  heroPlaceholderText: {
    fontSize: 12,
  },

  // ── Price strip ───────────────────────────────────────────
  priceStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  pricePrimary: {
    fontWeight: '900',
    fontSize: 28,
    letterSpacing: -1,
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  // ── Product meta (name, category) ────────────────────────
  productMeta: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  productName: {
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  productCode: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  // ── Onglets ───────────────────────────────────────────────
  tabPillsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  tabPillText: {
    fontWeight: '700',
    fontSize: 13,
  },

  // ── Tab scroll container ──────────────────────────────────
  tabContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 40,
  },

  // ── KPI Grid ─────────────────────────────────────────────
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.md,
  },
  kpiCard: {
    maxWidth: '47%',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    ...shadows.card,
  },
  kpiIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  kpiSub: {
    fontSize: 11,
    marginTop: 2,
  },

  // ── Promo banner ─────────────────────────────────────────
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  promoBannerTitle: {
    fontWeight: '800',
    fontSize: 13,
  },
  promoBannerSub: {
    fontSize: 11,
    marginTop: 2,
  },

  // ── Stock action banner ───────────────────────────────────
  stockActionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  stockActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  stockActionTitle: {
    fontWeight: '800',
    fontSize: 14,
  },
  stockActionSub: {
    fontSize: 11,
    marginTop: 2,
  },
  actionGoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  actionGoBtnText: {
    fontWeight: '800',
    fontSize: 12,
  },

  // ── Fiche technique ───────────────────────────────────────
  detailsCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  detailKey: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  detailDivider: {
    height: 1,
  },
  descTitle: {
    fontWeight: '800',
    fontSize: 13,
    marginTop: spacing.md,
    marginBottom: 6,
  },
  descBody: {
    fontSize: 13,
    lineHeight: 20,
  },

  // ── Sparkline section ─────────────────────────────────────
  sparkSection: {
    marginBottom: spacing.md,
  },
  sparkTitle: {
    fontWeight: '800',
    fontSize: 14,
    marginBottom: spacing.sm,
  },
});
