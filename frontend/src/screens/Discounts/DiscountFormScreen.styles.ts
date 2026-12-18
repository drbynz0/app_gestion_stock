/**
 * DiscountFormScreen.styles.ts
 * Design du formulaire de création / modification d'une promotion.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── Top bar ───────────────────────────────────────────────
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  navTitle: {
    fontWeight: '800',
    fontSize: 16,
  },

  // ── ScrollView ────────────────────────────────────────────
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },

  // ── Bandeau info "aucun article éligible" ─────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },

  // ── Card générique ────────────────────────────────────────
  card: {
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

  // ── Dropdown sélection produit ────────────────────────────
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  selectLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  selectValue: {
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2,
  },
  menuContent: {
    borderWidth: 1,
    borderRadius: radii.md,
  },

  // ── Ligne de 2 champs côte à côte ────────────────────────
  row: {
    flexDirection: 'row',
  },

  // ── Sous-label ────────────────────────────────────────────
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: 6,
  },

  // ── Chips de remise rapide ────────────────────────────────
  shortcutsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.sm,
  },
  chip: {
    borderRadius: radii.pill,
  },

  // ── Boîte remise calculée ─────────────────────────────────
  calculatedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginTop: 6,
  },
  calculatedText: {
    fontWeight: '700',
    fontSize: 13,
  },

  // ── Erreur serveur ────────────────────────────────────────
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 12,
  },

  // ── Bouton submit ─────────────────────────────────────────
  submitBtn: {
    height: 52,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
    ...shadows.glowGreen,
  },
  submitBtnText: {
    fontWeight: '800',
    fontSize: 15,
  },
});
