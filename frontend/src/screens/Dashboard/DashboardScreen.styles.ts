/**
 * DashboardScreen.styles.ts
 * Design du tableau de bord principal.
 */
import { StyleSheet } from 'react-native';
import { spacing, radii, shadows, buildAppTheme } from '@theme/theme';

const theme = buildAppTheme();

export const s = StyleSheet.create({
  // containeur principal
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },

  // â”€â”€ SÃ©lecteur de pÃ©riode â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  timeRangeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  timePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  timePillText: {
    fontSize: 11,
  },

  // â”€â”€ KPI Cards â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // (rÃ©utilise common.kpiGrid / common.kpiCard)

  // â”€â”€ Carte graphique â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Saisie KPI reels
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  metricsStack: {
    marginBottom: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiNum: {
    fontWeight: '900',
    fontSize: 20,
    marginTop: 2,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },

  businessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  businessCard: {
    flexGrow: 1,
    flexBasis: 220,
    minWidth: 0,
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.md,
    gap: 8,
  },
  businessCardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  businessValue: {
    fontWeight: '900',
  },
  movementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  movementIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  movementDetails: {
    flex: 1,
    minWidth: 0,
  },
  noMovements: {
    padding: spacing.md,
    color: '#94A3B8',
  },

  chartCard: {
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chartEmpty: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: -8,
  },

  // â”€â”€ En-tÃªte de section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },

  // â”€â”€ Chip "LIVE" â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  liveText: {
    color: '#6fc6e0',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // â”€â”€ Carrousel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  carouselContainer: {
    paddingVertical: 4,
  },

  // â”€â”€ Tableau de stock â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  stockListCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  stockRowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  stockRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  productAvatar: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  productAvatarText: {
    fontWeight: '900',
    color: '#FFFFFF',
    fontSize: 14,
  },
  stockRowCenter: {
    paddingHorizontal: spacing.xs,
  },
  stockRowRight: {
    alignItems: 'flex-end',
    minWidth: 70,
  },
});
