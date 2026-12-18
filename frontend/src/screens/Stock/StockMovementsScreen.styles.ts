/**
 * StockMovementsScreen.styles.ts
 * Design de l'écran des mouvements de stock et de son modal de saisie.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  // ── En-têtes de page ──────────────────────────────────────
  headerTitleWrap: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  pageTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    opacity: 0.5,
  },

  // ── Bande de stats ────────────────────────────────────────
  statsStrip: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  statBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 3,
  },
  statNum: {
    fontWeight: '900',
    fontSize: 16,
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },

  // ── Barre de recherche ────────────────────────────────────
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  searchWrapRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchbar: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  scanIconBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Filtres types ─────────────────────────────────────────
  filtersScroll: {
    paddingVertical: spacing.xs,
  },
  filterList: {
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  chip: {
    marginRight: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },

  // ── Liste des mouvements ──────────────────────────────────
  list: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: spacing.sm,
  },

  // ── Carte mouvement ───────────────────────────────────────
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timestamp: {
    fontSize: 11,
  },
  cardBody: {
    marginTop: 4,
  },
  productName: {
    fontWeight: '800',
  },
  productCode: {
    marginTop: 2,
    fontSize: 11,
  },
  ref: {
    marginTop: 4,
    fontWeight: '700',
  },
  reason: {
    marginTop: 2,
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
  location: {
    fontWeight: '700',
  },

  // ── FAB ──────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },

  // ── Modal nouveau mouvement ──────────────────────────────
  modal: {
    flex: 1,
    margin: 0,
    borderRadius: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 52,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalTitle: {
    fontWeight: '800',
    fontSize: 16,
  },
  modalSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  modalSaveBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
  modalScroll: {
    padding: spacing.md,
    gap: spacing.sm,
  },

  // ── Section dans le modal ─────────────────────────────────
  modalSection: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontWeight: '800',
    fontSize: 14,
  },

  // ── Grille sélection type d'opération ────────────────────
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    gap: 6,
  },
  typeCardLabel: {
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
  },

  // ── Article sélectionné ───────────────────────────────────
  selectedProductBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  selectedProductName: {
    fontWeight: '800',
    fontSize: 13,
  },
  selectedProductSub: {
    fontSize: 11,
    marginTop: 2,
  },

  // ── Liste produits filtrés ────────────────────────────────
  productList: {
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: 240,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  productRowName: {
    fontWeight: '700',
    fontSize: 13,
  },
  productRowCode: {
    fontSize: 11,
    marginTop: 1,
  },
  noResultText: {
    textAlign: 'center',
    padding: spacing.md,
    fontSize: 12,
  },

  // ── Stepper quantité ─────────────────────────────────────
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  qtyBtn: {
    width: 48,
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    flex: 1,
    height: 52,
  },

  // ── Emplacements ──────────────────────────────────────────
  locSection: {},
  locLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  locGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  locChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  locChipText: {
    fontWeight: '700',
    fontSize: 12,
  },

  // ── Scan pill (dans section article) ─────────────────────
  scanPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  scanPillText: {
    fontWeight: '800',
    fontSize: 11,
  },

  // ── Erreur formulaire ────────────────────────────────────
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
});
