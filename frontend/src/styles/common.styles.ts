/**
 * common.styles.ts
 * ─────────────────────────────────────────────────────────────
 * Styles partagés entre tous les screens de l'application.
 * Ce fichier centralise les patterns de layout récurrents :
 * containers, top-bars, boutons, cartes, formulaires, etc.
 *
 * Usage dans un screen :
 *   import {common} from '@styles/common.styles';
 *   style={common.screen}
 *
 * Pour les styles spécifiques à un screen, importe le fichier
 * dédié  :  import {s} from './MonScreen.styles';
 * ─────────────────────────────────────────────────────────────
 */

import { StyleSheet, Platform } from 'react-native';
import { spacing, radii, shadows } from '@theme/theme';

export const common = StyleSheet.create({
  // ── Containers de base ────────────────────────────────────
  screen: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  col: {
    flexDirection: 'column',
  },
  flex1: {
    flex: 1,
  },

  // ── Top Navigation Bar ─────────────────────────────────────
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  topNavTitle: {
    fontWeight: '800',
    fontSize: 16,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },

  // ── En-têtes de section dans les listes ───────────────────
  pageHeaderWrap: {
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

  // ── Cartes génériques ─────────────────────────────────────
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    ...shadows.card,
  },
  formCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontWeight: '800',
    fontSize: 14,
  },

  // ── Modals plein-écran ─────────────────────────────────────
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

  // ── Sections dans les modals / formulaires ────────────────
  section: {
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

  // ── Boutons principaux ─────────────────────────────────────
  primaryBtn: {
    height: 52,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.glowGreen,
  },
  primaryBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  pillBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },

  // ── Bandeaux d'information ─────────────────────────────────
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

  // ── Boîtes d'erreur ────────────────────────────────────────
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 12,
  },

  // ── Grille KPI 2 colonnes ─────────────────────────────────
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.md,
  },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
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

  // ── Badges de statut ─────────────────────────────────────
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontWeight: '800',
    fontSize: 11,
  },

  // ── Stepper +/- ──────────────────────────────────────────
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontWeight: '900',
    minWidth: 32,
    textAlign: 'center',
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

  // ── Bande de stats horizontale ────────────────────────────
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

  // ── Contenu scrollable ─────────────────────────────────────
  listContent: {
    padding: spacing.md,
    paddingBottom: 120,
    gap: spacing.sm,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },

  // ── Bouton scan barcode ───────────────────────────────────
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
  scanIconBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Floating bottom bar ───────────────────────────────────
  floatingBottom: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    borderTopWidth: 1,
  },

  // ── FAB ──────────────────────────────────────────────────
  fab: {
    position: 'absolute' as const,
    right: spacing.md,
    bottom: 86,
    borderRadius: radii.pill,
    ...shadows.glowGreen,
  },

  // ── Dropdown / Select button ──────────────────────────────
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginVertical: spacing.xs,
  },
  selectBtnLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  selectBtnValue: {
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2,
  },
  menuContent: {
    borderWidth: 1,
    borderRadius: radii.md,
  },

  // ── Switch row ────────────────────────────────────────────
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  switchTitle: {
    fontWeight: '700',
    fontSize: 13,
  },
  switchSub: {
    fontSize: 11,
  },
});
