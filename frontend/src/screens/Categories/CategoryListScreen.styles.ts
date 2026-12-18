/**
 * CategoryListScreen.styles.ts
 * Design de la liste des catégories.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {flex: 1},

  // ── Top Navigation ─────────────────────────────────────────
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  titleWrap: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  navTitle: {
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  navSubtitle: {
    fontSize: 12,
    opacity: 0.6,
    color: '#FFFFFF',
    marginTop: 2,
  },
  addBtnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: '#6fc6e0',
    ...shadows.glowGreen,
  },
  addBtnText: {
    fontWeight: '800',
    fontSize: 13,
    color: '#051A11',
  },

  // ── En-tête alternatif ────────────────────────────────────
  headerWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  pageTitle: {fontWeight: '900', letterSpacing: -0.5},
  pageSubtitle: {opacity: 0.6, fontSize: 12, marginTop: 2},
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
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
    paddingBottom: 115,
    gap: 0,
  },

  // ── Carte catégorie ───────────────────────────────────────
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: '#131A28',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginRight: spacing.md,
  },
  cardContent: {flex: 1},
  catName: {fontWeight: '800', fontSize: 15},
  catDesc: {fontSize: 12, marginTop: 2, opacity: 0.45},
  catHint: {fontSize: 11, marginTop: 2, opacity: 0.3},
  actions: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
  },
  rightArrow: {marginLeft: spacing.sm},
});
