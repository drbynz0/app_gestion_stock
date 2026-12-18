import React from 'react';
import {View, StyleSheet, Pressable, Image} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {SparklineChart} from './SparklineChart';
import {Product} from '@app-types/models';
import {radii, spacing, shadows} from '@theme/theme';
import {formatMoney} from '@utils/currency';

interface Props {
  product: Product;
  onPress?: () => void;
}

export function StockCarouselCard({product, onPress}: Props) {
  const theme = useTheme();
  const isCritical = product.stock <= 5;
  const isOutOfStock = product.stock <= 0;

  const sparkColor = isOutOfStock ? '#FF4757' : isCritical ? '#FFA502' : '#6fc6e0';
  const sparkData = isOutOfStock
    ? [60, 50, 45, 30, 20, 10, 5, 0]
    : isCritical
    ? [80, 75, 65, 50, 40, 30, 15, 8]
    : [30, 35, 45, 50, 65, 70, 85, 95];

  const statusLabel = isOutOfStock ? 'Rupture' : isCritical ? 'Alerte' : 'En stock';
  const statusIcon = isOutOfStock ? 'arrow-down' : isCritical ? 'alert-outline' : 'arrow-up';
  const borderAccent = isOutOfStock
    ? 'rgba(255, 71, 87, 0.2)'
    : isCritical
    ? 'rgba(255, 165, 2, 0.2)'
    : 'rgba(0, 229, 153, 0.15)';

  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: borderAccent,
        },
        pressed && {opacity: 0.85, transform: [{scale: 0.97}]},
      ]}>
      {/* Header: Avatar / Image Principale + Name */}
      <View style={styles.topRow}>
        {product.images && product.images.length > 0 && product.images[0].image ? (
          <Image
            source={{uri: product.images[0].image}}
            style={[styles.avatarBox, {borderColor: `${sparkColor}40`}]}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.avatarBox, {backgroundColor: `${sparkColor}15`, borderColor: `${sparkColor}30`}]}>
            <Text style={[styles.avatarLetter, {color: sparkColor}]}>
              {product.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.infoCol}>
          <Text variant="titleSmall" numberOfLines={1} style={[styles.title, {color: theme.colors.onSurface}]}>
            {product.name}
          </Text>
          <Text variant="bodySmall" style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
            {product.marque || product.code}
          </Text>
        </View>
      </View>

      {/* Price display */}
      <View style={styles.priceSection}>
        <Text variant="headlineSmall" style={[styles.priceText, {color: theme.colors.onSurface}]}>
          {formatMoney(product.price)}
        </Text>
      </View>

      {/* Status badge */}
      <View style={[styles.statusBadge, {backgroundColor: `${sparkColor}12`}]}>
        <Icon source={statusIcon} size={12} color={sparkColor} />
        <Text style={[styles.statusText, {color: sparkColor}]}>
          {isOutOfStock ? statusLabel : `${product.stock} unités · ${statusLabel}`}
        </Text>
      </View>

      {/* Sparkline */}
      <View style={styles.sparklineWrap}>
        <SparklineChart
          data={sparkData}
          color={sparkColor}
          width={145}
          height={34}
          strokeWidth={2}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 178,
    borderRadius: radii.lg,
    borderWidth: 1,
    marginRight: spacing.sm,
    overflow: 'hidden',
    padding: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarBox: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  avatarLetter: {
    fontWeight: '900',
    fontSize: 14,
  },
  infoCol: {
    flex: 1,
  },
  title: {
    fontWeight: '800',
    color: '#FFFFFF',
    fontSize: 13,
  },
  subtitle: {
    opacity: 0.4,
    fontSize: 10,
    marginTop: 1,
    color: '#FFFFFF',
  },
  priceSection: {
    marginTop: spacing.md,
  },
  priceText: {
    fontWeight: '900',
    letterSpacing: -0.5,
    color: '#FFFFFF',
    fontSize: 22,
  },
  priceCurrency: {
    fontWeight: '700',
    fontSize: 14,
    opacity: 0.5,
    color: '#FFFFFF',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginTop: 6,
  },
  statusText: {
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.2,
  },
  sparklineWrap: {
    marginTop: spacing.sm,
    alignItems: 'flex-start',
  },
});
