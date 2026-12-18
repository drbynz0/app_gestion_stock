/**
 * SupplierListScreen.styles.ts
 * Design de la liste des fournisseurs.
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
  searchbar: {borderRadius: radii.md, borderWidth: 1, height: 46, marginBottom: spacing.sm},
  searchInput: {fontSize: 13, minHeight: 0},

  // ── Liste ─────────────────────────────────────────────────
  listContent: {padding: spacing.md, paddingBottom: 40, gap: 10},

  // ── Carte fournisseur ─────────────────────────────────────
  supplierCard: {borderRadius: radii.xl, borderWidth: 1, overflow: 'hidden'},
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
    backgroundColor: 'rgba(165, 94, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameCol: {flex: 1},
  supplierName: {fontWeight: '800', fontSize: 15},
  contactRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3},
  respoText: {fontSize: 12},
  icePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  icePillText: {color: '#A55EEA', fontSize: 10, fontWeight: '700'},
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  contactItem: {flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '50%'},
  contactText: {fontSize: 12},
});
