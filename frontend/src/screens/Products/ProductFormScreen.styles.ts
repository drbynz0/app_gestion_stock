/**
 * ProductFormScreen.styles.ts
 * Design du formulaire de création / modification d'article.
 */
import {StyleSheet, Platform} from 'react-native';
import {spacing, radii, shadows} from '@theme/theme';

export const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  // ── Top bar ──────────────────────────────────────────────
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

  // ── Uploader image ────────────────────────────────────────
  imageUploaderCard: {
    height: 180,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginBottom: spacing.md,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadEmpty: {
    alignItems: 'center',
    gap: 6,
  },
  uploadIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  uploadTitle: {
    fontWeight: '700',
    fontSize: 14,
  },
  uploadSub: {
    fontSize: 12,
  },
  previewContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlayPill: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(7, 10, 15, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  imageOverlayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // ── Form card ─────────────────────────────────────────────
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
  row: {
    flexDirection: 'row',
  },

  // ── Category dropdown ─────────────────────────────────────
  categorySelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginVertical: spacing.xs,
  },
  categorySelectLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  categorySelectValue: {
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2,
  },
  menuContent: {
    borderWidth: 1,
    borderRadius: radii.md,
  },

  // ── Inline barcode scan button ────────────────────────────
  inlineScanBtn: {
    position: 'absolute',
    right: 8,
    top: 14,
    padding: 6,
    borderRadius: radii.sm,
  },

  // ── Switch promotion ──────────────────────────────────────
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

  // ── Zone prix promo ──────────────────────────────────────
  promoPriceContainer: {
    marginTop: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 6,
  },
  promoPriceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  promoPriceLabel: {
    fontWeight: '800',
    fontSize: 13,
    flex: 1,
  },
  promoPriceSub: {
    fontSize: 11,
    marginTop: 2,
  },
  discountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  discountBadgeText: {
    fontWeight: '900',
    fontSize: 12,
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

  // ── Bouton Submit ─────────────────────────────────────────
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
