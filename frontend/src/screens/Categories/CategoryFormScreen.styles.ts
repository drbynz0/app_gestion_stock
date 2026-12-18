/**
 * CategoryFormScreen.styles.ts
 * Design du formulaire de création / modification d'une catégorie.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── Top nav ───────────────────────────────────────────────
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

  // ── Scroll ────────────────────────────────────────────────
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },

  // ── Form card ─────────────────────────────────────────────
  formCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.lg,
  },
  headerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontWeight: '800',
    fontSize: 15,
  },
  cardSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },

  // ── Erreur ────────────────────────────────────────────────
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginVertical: spacing.sm,
  },
  errorText: {
    color: '#FF4757',
    fontSize: 12,
  },

  // ── Bouton submit ─────────────────────────────────────────
  submitBtn: {
    height: 50,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.md,
    ...shadows.glowGreen,
  },
  submitBtnText: {
    fontWeight: '800',
    fontSize: 14,
  },
});
