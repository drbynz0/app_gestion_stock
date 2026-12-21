import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput,
  HelperText,
  Menu,
  Icon,
  useTheme,
  Chip,
  Surface,
} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {DiscountsStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {discountService} from '@api/services/discountService';
import {productService} from '@api/services/productService';
import {Product} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {spacing, radii, shadows, useDynamicColors} from '@theme/theme';
import {formatMoney, getCurrencyUnit} from '@utils/currency';

type Nav = NativeStackNavigationProp<DiscountsStackParamList, 'DiscountForm'>;
type Rt = RouteProp<DiscountsStackParamList, 'DiscountForm'>;

const DISCOUNT_SHORTCUTS = [10, 15, 20, 25, 30, 50];

export function DiscountFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const colors = useDynamicColors();
  const isEdit = !!params?.discountId;

  // Tous les produits et uniquement ceux qui ont on_promo = true
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [promoProducts, setPromoProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState<number | null>(null);
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [normalPrice, setNormalPrice] = useState('');
  const [promoPrice, setPromoPrice] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const prods = await productService.list();
        setAllProducts(prods);
        // Seuls les articles avec on_promo actif peuvent avoir une promotion
        const eligible = prods.filter(p => p.on_promo);
        setPromoProducts(eligible);

        if (isEdit && params.discountId) {
          const d = await discountService.get(params.discountId);
          setProductId(d.product_id);
          setTitle(d.title);
          setNormalPrice(String(d.normal_price));
          setPromoPrice(String(d.promotion_price));
          setDescription(d.description ?? '');
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params?.discountId]);

  const applyDiscountPercent = (percent: number) => {
    const regular = Number(normalPrice);
    if (regular > 0) {
      const discounted = regular * (1 - percent / 100);
      setPromoPrice(discounted.toFixed(2));
    }
  };

  const normalVal = Number(normalPrice) || 0;
  const promoVal = Number(promoPrice) || 0;
  const calculatedPercent =
    normalVal > 0 && promoVal > 0 && promoVal < normalVal
      ? Math.round(((normalVal - promoVal) / normalVal) * 100)
      : null;

  const handleSubmit = async () => {
    if (!productId) {
      setError('Veuillez sélectionner un article.');
      return;
    }
    if (!title.trim()) {
      setError('Veuillez saisir un intitulé pour la promotion.');
      return;
    }
    if (!promoVal || promoVal <= 0) {
      setError('Saisissez un prix promotionnel supérieur à 0.');
      return;
    }
    if (promoVal >= normalVal && normalVal > 0) {
      setError('Le prix promotionnel doit être strictement inférieur au prix normal.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const product = allProducts.find(p => p.id === productId);
      const payload = {
        title: title.trim(),
        product_id: productId,
        product_name: product?.name ?? '',
        product_category: product?.category?.id ?? 0,
        normal_price: Number(normalPrice),
        promotion_price: promoVal,
        description: description.trim(),
        validity: 'active',
      };
      if (isEdit && params.discountId) {
        await discountService.update(params.discountId, payload);
      } else {
        await discountService.create(payload);
      }
      notifySuccess(isEdit ? 'Promotion modifiée avec succès !' : 'Promotion créée avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement de l'offre..." />;
  const selectedProduct = allProducts.find(p => p.id === productId);
  const noEligibleProducts = promoProducts.length === 0;

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top Bar */}
      <View
        style={[
          styles.topNav,
          {
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.outline,
          },
        ]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({pressed}) => [
            styles.navCircleBtn,
            {borderColor: theme.colors.outline},
            pressed && {opacity: 0.7},
          ]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>
        <Text style={[styles.navTitle, {color: theme.colors.onSurface}]}>
          {isEdit ? 'Modifier la Promotion' : 'Nouvelle Offre Spéciale'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">

        {/* Bandeau informatif si aucun produit éligible */}
        {noEligibleProducts && !isEdit && (
          <Surface
            style={[styles.infoBanner, {backgroundColor: theme.colors.surface, borderColor: colors.warningBg}]}
            elevation={0}>
            <Icon source="information-outline" size={20} color={colors.warning} />
            <Text style={[styles.infoBannerText, {color: theme.colors.onSurfaceVariant}]}>
              Pour créer une promotion, activez d'abord{' '}
              <Text style={{fontWeight: '800', color: colors.warning}}>"Article en promotion"</Text>
              {' '}dans la fiche produit concerné.
            </Text>
          </Surface>
        )}

        {/* Card 1 : Produit concerné */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="package-variant" size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Article bénéficiaire
            </Text>
          </View>

          <Menu
            visible={productMenuOpen}
            onDismiss={() => setProductMenuOpen(false)}
            contentStyle={[styles.menuContent, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
            anchor={
              <Pressable
                onPress={() => !noEligibleProducts && setProductMenuOpen(true)}
                style={[
                  styles.selectBtn,
                  {
                    borderColor: noEligibleProducts ? colors.warningBg : (selectedProduct ? colors.primaryBorder : theme.colors.outline),
                    opacity: noEligibleProducts ? 0.6 : 1,
                  },
                ]}>
                <View style={{flex: 1}}>
                  <Text style={[styles.selectLabel, {color: theme.colors.onSurfaceVariant}]}>
                    {noEligibleProducts ? 'Aucun article éligible à la promotion' : 'Produit à remiser'}
                  </Text>
                  <Text style={[styles.selectValue, {color: theme.colors.onSurface}]}>
                    {selectedProduct
                      ? `${selectedProduct.name} (${selectedProduct.code})`
                      : noEligibleProducts
                      ? 'Activez "Article en promotion" dans la fiche produit'
                      : 'Sélectionner dans le catalogue...'}
                  </Text>
                </View>
                <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            }>
            {promoProducts.map(p => (
              <Menu.Item
                key={p.id}
                title={`${p.name} · ${formatMoney(p.price)}`}
                titleStyle={{
                  color: p.id === productId ? colors.primary : theme.colors.onSurface,
                  fontWeight: p.id === productId ? '800' : '500',
                }}
                onPress={() => {
                  setProductId(p.id);
                  setNormalPrice(String(p.price));
                  if (!title) setTitle(`Offre Spéciale - ${p.name}`);
                  setProductMenuOpen(false);
                }}
              />
            ))}
          </Menu>

          <TextInput
            mode="outlined"
            label="Intitulé commercial de la promotion"
            placeholder="Ex: Vente Flash Printemps, Destockage..."
            value={title}
            onChangeText={setTitle}
            style={{marginTop: spacing.md}}
          />
        </View>

        {/* Card 2 : Tarification & Remise */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="sale" size={18} color={colors.warning} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Conditions Tarifaires
            </Text>
          </View>

          <View style={styles.row}>
            <View style={{flex: 1, marginRight: spacing.xs}}>
              <TextInput
                mode="outlined"
                label={`Prix régulier (${getCurrencyUnit()})`}
                value={normalPrice}
                onChangeText={setNormalPrice}
                keyboardType="numeric"
              />
            </View>
            <View style={{flex: 1, marginLeft: spacing.xs}}>
              <TextInput
                mode="outlined"
                label={`Prix remisé (${getCurrencyUnit()})`}
                value={promoPrice}
                onChangeText={setPromoPrice}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Shortcut Chips */}
          <Text style={[styles.subLabel, {color: theme.colors.onSurfaceVariant}]}>
            Appliquer une remise instantanée :
          </Text>
          <View style={styles.shortcutsRow}>
            {DISCOUNT_SHORTCUTS.map(pct => (
              <Chip
                key={pct}
                onPress={() => applyDiscountPercent(pct)}
                style={[styles.chip, {backgroundColor: colors.primaryBg}]}
                textStyle={{fontSize: 11, fontWeight: '700', color: colors.primary}}>
                -{pct}%
              </Chip>
            ))}
          </View>

          {/* Calculated Badge */}
          {calculatedPercent !== null && (
            <View style={[styles.calculatedBox, {backgroundColor: colors.primaryBg}]}>
              <Icon source="percent-box" size={18} color={colors.primary} />
              <Text style={[styles.calculatedText, {color: colors.primary}]}>
                Remise calculée : -{calculatedPercent}% ({formatMoney(normalVal - promoVal)} d'économie)
              </Text>
            </View>
          )}
        </View>

        {/* Card 3 : Conditions & Détails */}
        <View
          style={[
            styles.card,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="text-box-outline" size={18} color={colors.secondary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Conditions & Notes
            </Text>
          </View>

          <TextInput
            mode="outlined"
            label="Conditions / Mention (optionnelle)"
            placeholder="Ex: Dans la limite des stocks disponibles..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Icon source="alert-circle-outline" size={18} color={colors.danger} />
            <HelperText type="error" style={styles.errorText}>
              {error}
            </HelperText>
          </View>
        ) : null}

        {/* Submit */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitting || (noEligibleProducts && !isEdit)}
          style={({pressed}) => [
            styles.submitBtn,
            {backgroundColor: colors.primary},
            pressed && {opacity: 0.85, transform: [{scale: 0.99}]},
            (submitting || (noEligibleProducts && !isEdit)) && {opacity: 0.5},
          ]}>
          <Text style={[styles.submitBtnText, {color: colors.onPrimary}]}>
            {submitting
              ? 'Enregistrement...'
              : isEdit
              ? 'Mettre à jour la promotion'
              : 'Publier la promotion'}
          </Text>
          <Icon source="check" size={20} color={colors.onPrimary} />
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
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
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 60,
  },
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
  row: {
    flexDirection: 'row',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: 6,
  },
  shortcutsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.sm,
  },
  chip: {
    borderRadius: radii.pill,
  },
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
