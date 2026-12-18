/**
 * InventoriesScreen.styles.ts
 * Design de l'écran des inventaires physiques et du modal de création.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── En-tête de page ───────────────────────────────────────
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
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },
  newBtnText: {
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

  // ── Liste inventaires ─────────────────────────────────────
  listContent: {
    padding: spacing.md,
    paddingBottom: 115,
    gap: spacing.sm,
  },

  // ── Carte inventaire ──────────────────────────────────────
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  cardTitle: {
    fontWeight: '800',
    marginTop: 4,
  },
  cardSubtitle: {
    opacity: 0.5,
    marginTop: 2,
    fontSize: 11,
  },
  cardFooter: {
    marginTop: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },

  // ── FAB ──────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },

  // ── Bandeau session de détail ────────────────────────────
  sessionBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    ...shadows.card,
  },
  scanBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  scanBannerBtnText: {
    fontWeight: '800',
    fontSize: 12,
  },

  // ── Liste lignes inventaire ───────────────────────────────
  detailList: {
    paddingBottom: 100,
  },
  lineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    ...shadows.card,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  diffBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.xs,
  },

  // ── Stepper comptage ──────────────────────────────────────
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontWeight: '900',
    minWidth: 32,
    textAlign: 'center',
  },

  // ── Bouton validation flottant ────────────────────────────
  floatingBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    borderTopWidth: 1,
  },
  validateBtn: {
    borderRadius: radii.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  validateBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },

  // ── Modal Nouvel inventaire ───────────────────────────────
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
  modalScroll: {
    padding: spacing.md,
    gap: spacing.sm,
  },

  // ── Bandeau info ──────────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },

  // ── Section formulaire modal ──────────────────────────────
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

  // ── Sélection entrepôt ────────────────────────────────────
  warehouseGrid: {
    gap: 8,
  },
  warehouseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.lg,
    borderWidth: 1.5,
  },
  warehouseCardName: {
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
  },
  warehouseCardCode: {
    fontSize: 11,
  },

  // ── Champs et hints ───────────────────────────────────────
  noDataText: {
    textAlign: 'center',
    padding: spacing.md,
    fontSize: 12,
  },
  fieldHint: {
    fontSize: 11,
    marginTop: 6,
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

  // ── Bouton démarrer session ───────────────────────────────
  startBtn: {
    height: 52,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
    ...shadows.glowGreen,
  },
  startBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
});
