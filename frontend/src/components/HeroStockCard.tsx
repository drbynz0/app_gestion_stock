import React, {useState} from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import {SparklineChart} from './SparklineChart';
import {radii, spacing, shadows} from '@theme/theme';
import {useBrandingStore} from '@store/brandingStore';
import {formatMoney, getCurrencyUnit} from '@utils/currency';
import Svg, {Defs, LinearGradient, Stop, Rect, Circle} from 'react-native-svg';
import {SvgIcon} from '@components/SvgIcon';

interface Props {
  totalValue: number;
  label?: string;
  subLabel?: string;
  chartData?: number[];
  growthPercent?: string;
  onReceiptPress: () => void;
  onIssuePress: () => void;
  onTransferPress: () => void;
  onInventoryPress: () => void;
}

/** Background gradient for the hero card */
function CardGradientBg() {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="heroBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#6fc6e0" stopOpacity="0.18" />
            <Stop offset="50%" stopColor="#00D2FF" stopOpacity="0.08" />
            <Stop offset="100%" stopColor="#A55EEA" stopOpacity="0.06" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" rx="28" fill="url(#heroBg)" />
        {/* Decorative orbs */}
        <Circle cx="85%" cy="15%" r="60" fill="rgba(0, 229, 153, 0.08)" />
        <Circle cx="10%" cy="90%" r="40" fill="rgba(0, 210, 255, 0.06)" />
      </Svg>
    </View>
  );
}

export function HeroStockCard({
  totalValue,
  label = 'VALORISATION DU STOCK',
  subLabel = 'valeur totale en stock',
  chartData,
  growthPercent,
  onReceiptPress,
  onIssuePress,
  onTransferPress,
  onInventoryPress,
}: Props) {
  const theme = useTheme();
  const currency = useBrandingStore(s => s.branding.currency);
  const [hidden, setHidden] = useState(false);

  const formattedValue = formatMoney(totalValue, currency);
  const [intPart, decPart] = formattedValue.split(',');

  return (
    <View style={[styles.card, {borderColor: 'rgba(0, 229, 153, 0.15)'}]}>
      <CardGradientBg />

      {/* Top bar: Label + Eye toggle */}
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <View style={styles.labelRow}>
            <View style={styles.labelDot} />
            <Text variant="labelSmall" style={styles.eyebrow}>
              {label}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => setHidden(h => !h)}
          style={({pressed}) => [styles.eyeBtn, pressed && {opacity: 0.65}]}>
          <SvgIcon
            name={hidden ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color="rgba(255, 255, 255, 0.5)"
          />
        </Pressable>
      </View>

      {/* Main Value */}
      <View style={styles.valueRow}>
        {hidden ? (
          <Text variant="displaySmall" style={styles.mainValue}>
            •••••••• {getCurrencyUnit(currency)}
          </Text>
        ) : (
          <View style={styles.numberRow}>
            <Text variant="displaySmall" style={styles.mainValue}>
              {intPart}
            </Text>
            <Text variant="headlineMedium" style={styles.decimalValue}>
              ,{decPart ?? '00'}
            </Text>
            <Text variant="titleMedium" style={styles.currency}>
              {' '}{currency}
            </Text>
          </View>
        )}
      </View>

      {/* Performance badge / subtitle */}
      <View style={styles.performanceRow}>
        {growthPercent ? (
          <View style={styles.greenPill}>
            <SvgIcon name="trending-up" size={14} color="#6fc6e0" />
            <Text style={styles.greenPillText}>{growthPercent}</Text>
          </View>
        ) : null}
        <Text style={styles.periodText}>{subLabel}</Text>
      </View>

      {/* Sparkline chart */}
      {chartData && chartData.length > 1 ? (
        <View style={styles.chartWrapper}>
          <SparklineChart
            data={chartData}
            color="#6fc6e0"
            width={310}
            height={52}
          />
        </View>
      ) : null}

      {/* Quick Actions Bar */}
      <View style={styles.actionsBar}>
        <QuickActionButton
          icon="arrow-down-bold"
          label="Entrée"
          color="#6fc6e0"
          onPress={onReceiptPress}
        />
        <View style={styles.actionDivider} />
        <QuickActionButton
          icon="arrow-up-bold"
          label="Sortie"
          color="#FF4757"
          onPress={onIssuePress}
        />
        <View style={styles.actionDivider} />
        <QuickActionButton
          icon="swap-horizontal"
          label="Transfert"
          color="#00D2FF"
          onPress={onTransferPress}
        />
        <View style={styles.actionDivider} />
        <QuickActionButton
          icon="clipboard-check-outline"
          label="Inventaire"
          color="#A55EEA"
          onPress={onInventoryPress}
        />
      </View>
    </View>
  );
}

function QuickActionButton({
  icon,
  label,
  color,
  onPress,
}: {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [styles.actionItem, pressed && {opacity: 0.7, transform: [{scale: 0.95}]}]}>
      <View style={[styles.actionCircle, {backgroundColor: `${color}15`, borderColor: `${color}30`}]}>
        <SvgIcon name={icon} size={20} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    backgroundColor: 'rgba(17, 23, 34, 0.9)',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 1,
  },
  labelGroup: {
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  labelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  eyebrow: {
    fontWeight: '800',
    letterSpacing: 1,
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 10,
  },
  eyeBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  valueRow: {
    marginTop: spacing.md,
    zIndex: 1,
  },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  mainValue: {
    fontWeight: '900',
    letterSpacing: -1.5,
    color: '#FFFFFF',
    fontSize: 38,
  },
  decimalValue: {
    fontWeight: '700',
    opacity: 0.45,
    color: '#FFFFFF',
    fontSize: 22,
  },
  currency: {
    fontWeight: '800',
    marginLeft: 4,
    color: '#6fc6e0',
    fontSize: 16,
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    zIndex: 1,
  },
  greenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6fc6e01f',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: '#6fc6e040',
    marginRight: 8,
  },
  greenPillText: {
    color: '#6fc6e0',
    fontWeight: '800',
    fontSize: 12,
  },
  periodText: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 12,
    fontWeight: '500',
  },
  chartWrapper: {
    marginVertical: spacing.md,
    alignItems: 'center',
    zIndex: 1,
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    zIndex: 1,
  },
  actionDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  actionItem: {
    alignItems: 'center',
    flex: 1,
  },
  actionCircle: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionLabel: {
    fontWeight: '700',
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 0.2,
    marginTop: 6,
  },
});
