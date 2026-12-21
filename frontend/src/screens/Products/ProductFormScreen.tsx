import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import {Text, Switch, Menu, HelperText, Icon, useTheme} from 'react-native-paper';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {launchImageLibrary} from 'react-native-image-picker';
import {ProductsStackParamList} from '@app-types/navigation';
import {FormTextInput} from '@components/FormTextInput';
import {ErrorState} from '@components/ErrorState';
import {LoadingScreen} from '@components/LoadingScreen';
import {productService, categoryService, ProductFormValues} from '@api/services/productService';
import {Category} from '@app-types/models';
import {extractErrorMessage} from '@api/client';
import {spacing, radii, shadows, useDynamicColors} from '@theme/theme';
import {BarcodeScannerModal} from '@components/BarcodeScannerModal';
import {ProductVariantsEditor} from '@components/ProductVariantsEditor';
import {ProductVariantOption} from '@app-types/models';
import {getCurrencyUnit} from '@utils/currency';
import {notifySuccess} from '@utils/notifications';

type Nav = NativeStackNavigationProp<ProductsStackParamList, 'ProductForm'>;
type Rt = RouteProp<ProductsStackParamList, 'ProductForm'>;

const schema = z
  .object({
    name: z.string().min(1, 'Le nom est requis'),
    marque: z.string().min(1, 'La marque est requise'),
    code: z.string().min(1, 'Le code est requis'),
    purchase_price: z
      .string()
      .trim()
      .optional()
      .refine(value => !value || (Number.isFinite(Number(value)) && Number(value) >= 0), "Saisissez un prix d'achat valide"),
    price: z
      .string()
      .trim()
      .min(1, 'Le prix est requis')
      .refine(value => Number.isFinite(Number(value)) && Number(value) >= 0, 'Saisissez un prix valide'),
    promo_price: z
      .string()
      .trim()
      .optional()
      .refine(value => !value || (Number.isFinite(Number(value)) && Number(value) > 0), 'Saisissez un prix remisé valide'),
    stock: z
      .string()
      .trim()
      .min(1, 'Le stock est requis')
      .refine(value => Number.isInteger(Number(value)) && Number(value) >= 0, 'Saisissez une quantité entière valide'),
    min_stock_threshold: z
      .string()
      .trim()
      .optional()
      .refine(value => !value || (Number.isInteger(Number(value)) && Number(value) >= 0), 'Saisissez un seuil entier valide'),
    description: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.promo_price && data.price) {
      const promo = Number(data.promo_price);
      const regular = Number(data.price);
      if (promo >= regular) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Le prix remisé doit être inférieur au prix normal',
          path: ['promo_price'],
        });
      }
    }
  });

type FormData = z.infer<typeof schema>;

export function ProductFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const colors = useDynamicColors();
  const isEdit = !!params?.productId;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [onPromo, setOnPromo] = useState(false);
  const [variantOptions, setVariantOptions] = useState<ProductVariantOption[]>([]);
  
  // Multi-images : jusqu'à 4 images
  interface LocalProductImage {
    id?: number;
    uri: string;
    name: string;
    type: string;
    file?: any;
    isRemote?: boolean;
  }
  const [pickedImages, setPickedImages] = useState<LocalProductImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const {control, handleSubmit, reset, setValue, watch} = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      marque: '',
      code: '',
      purchase_price: '',
      price: '',
      promo_price: '',
      stock: '',
      min_stock_threshold: '5',
      description: '',
    },
  });

  const priceValue = watch('price');
  const promoPriceValue = watch('promo_price');
  const purchasePriceValue = watch('purchase_price');

  // Calcul automatique du pourcentage de marge brute
  const marginPercent =
    priceValue && purchasePriceValue && Number(priceValue) > 0 && Number(purchasePriceValue) > 0
      ? Math.round(((Number(priceValue) - Number(purchasePriceValue)) / Number(priceValue)) * 100)
      : null;

  // Calcul automatique du pourcentage de remise
  const discountPercent =
    priceValue && promoPriceValue && Number(priceValue) > 0 && Number(promoPriceValue) > 0
      ? Math.round(((Number(priceValue) - Number(promoPriceValue)) / Number(priceValue)) * 100)
      : null;

  useEffect(() => {
    (async () => {
      setLoadError(false);
      try {
        const cats = await categoryService.list();
        setCategories(cats);
        if (isEdit && params.productId) {
          const product = await productService.get(params.productId);
          reset({
            name: product.name,
            marque: product.marque,
            code: product.code,
            purchase_price: product.purchase_price ? String(product.purchase_price) : '',
            price: String(product.price),
            promo_price: product.promo_price ? String(product.promo_price) : '',
            stock: String(product.stock),
            min_stock_threshold: String(product.min_stock_threshold ?? 5),
            description: product.description ?? '',
          });
          setCategoryId(product.category?.id ?? null);
          setOnPromo(product.on_promo);
          setVariantOptions(Array.isArray(product.variant_options) ? product.variant_options : []);
          if (product.images?.length) {
            setPickedImages(
              product.images.slice(0, 4).map(img => ({
                id: img.id,
                uri: img.image,
                name: 'photo.jpg',
                type: 'image/jpeg',
                isRemote: true,
              })),
            );
          }
        } else if (cats.length) {
          setCategoryId(cats[0].id);
        }
      } catch (err) {
        setLoadError(true);
        setServerError(extractErrorMessage(err, 'Impossible de charger le formulaire.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params?.productId, reloadKey, reset]);

  const handlePickImage = async () => {
    if (pickedImages.length >= 4) {
      setServerError('Maximum 4 images par produit.');
      return;
    }
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/jpeg,image/png,image/webp,image/jpg';
      input.multiple = true;
      input.onchange = (e: any) => {
        const files: File[] = Array.from(e.target?.files || []);
        const remainingSlots = 4 - pickedImages.length;
        const toAdd = files.slice(0, remainingSlots).map(file => ({
          uri: URL.createObjectURL(file),
          name: file.name,
          type: file.type || 'image/jpeg',
          file,
        }));
        setPickedImages(prev => [...prev, ...toAdd]);
      };
      input.click();
      return;
    }
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      selectionLimit: 4 - pickedImages.length,
    });
    if (result.assets && result.assets.length > 0) {
      const newItems: LocalProductImage[] = result.assets
        .filter(a => !!a.uri)
        .map(a => ({
          uri: a.uri!,
          name: a.fileName || 'photo.jpg',
          type: a.type || 'image/jpeg',
        }));
      setPickedImages(prev => [...prev, ...newItems].slice(0, 4));
    }
  };

  const handleRemoveImage = (index: number) => {
    const item = pickedImages[index];
    if (item?.id) {
      setRemovedImageIds(prev => [...prev, item.id!]);
    }
    setPickedImages(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: FormData) => {
    if (!categoryId) {
      setServerError('Veuillez sélectionner une catégorie.');
      return;
    }
    setServerError(null);
    setSubmitting(true);
    try {
      const newImages = pickedImages.filter(img => !img.isRemote);
      const payload: ProductFormValues = {
        name: values.name,
        marque: values.marque,
        code: values.code,
        purchase_price: values.purchase_price ? Number(values.purchase_price) : null,
        price: Number(values.price),
        promo_price: onPromo && values.promo_price ? Number(values.promo_price) : null,
        stock: Number(values.stock),
        min_stock_threshold: values.min_stock_threshold ? Number(values.min_stock_threshold) : 5,
        description: values.description,
        category_id: categoryId,
        on_promo: onPromo,
        variant_options: variantOptions,
        removed_image_ids: removedImageIds.length > 0 ? removedImageIds : undefined,
        images: newImages.length > 0
          ? newImages.map(img => ({
              uri: img.uri,
              name: img.name || 'photo.jpg',
              type: img.type || 'image/jpeg',
              file: img.file,
            }))
          : undefined,
      };

      if (isEdit && params.productId) {
        await productService.update(params.productId, payload);
      } else {
        await productService.create(payload);
      }

      notifySuccess(isEdit ? 'Produit modifié avec succès !' : 'Produit enregistré avec succès !');
      navigation.goBack();
    } catch (err) {
      setServerError(extractErrorMessage(err, "Impossible d'enregistrer le produit."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement du formulaire..." />;
  if (loadError)
    return (
      <ErrorState
        description={serverError ?? undefined}
        onRetry={() => setReloadKey(value => value + 1)}
      />
    );

  const selectedCategory = categories.find(c => c.id === categoryId);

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
          {isEdit ? "Modifier l'article" : 'Nouvel Article'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Photo Uploader Card — Multi-images jusqu'à 4 photos */}
        <View style={styles.multiImageSection}>
          <View style={styles.multiImageHeader}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              <Icon source="image-multiple-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
                Photos du produit ({pickedImages.length}/4)
              </Text>
            </View>
            <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>
              Max 4 images
            </Text>
          </View>

          <View style={styles.imageGrid}>
            {pickedImages.map((img, idx) => (
              <View key={idx} style={styles.imageSlot}>
                <Image source={{uri: img.uri}} style={styles.gridThumb} resizeMode="cover" />
                {idx === 0 && (
                  <View style={styles.mainBadge}>
                    <Text style={styles.mainBadgeText}>Principale</Text>
                  </View>
                )}
                <Pressable
                  onPress={() => handleRemoveImage(idx)}
                  hitSlop={8}
                  style={styles.removeImageBtn}>
                  <Icon source="close" size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}

            {pickedImages.length < 4 && (
              <Pressable
                onPress={handlePickImage}
                style={({pressed}) => [
                  styles.addImageSlot,
                  {borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant},
                  pressed && {opacity: 0.7},
                ]}>
                <Icon source="camera-plus-outline" size={24} color={colors.primary} />
                <Text style={[styles.addImageText, {color: colors.primary}]}>
                  {pickedImages.length === 0 ? 'Ajouter photo' : 'Ajouter'}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Identification Form Card */}
        <View
          style={[
            styles.formCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="tag-text-outline" size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Identification de l'article
            </Text>
          </View>

          <FormTextInput control={control} name="name" label="Désignation du produit" />

          <View style={styles.row}>
            <View style={{flex: 1, marginRight: spacing.xs}}>
              <FormTextInput control={control} name="marque" label="Marque / Fabricant" />
            </View>
            <View style={{flex: 1, marginLeft: spacing.xs}}>
              <View style={{position: 'relative'}}>
                <FormTextInput control={control} name="code" label="Code / SKU" />
                <Pressable
                  onPress={() => setScannerOpen(true)}
                  style={[styles.inlineScanBtn, {backgroundColor: colors.primaryBg}]}>
                  <Icon source="barcode-scan" size={20} color={colors.primary} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Category Dropdown */}
          <Menu
            visible={categoryMenuOpen}
            onDismiss={() => setCategoryMenuOpen(false)}
            contentStyle={[styles.menuContent, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}
            anchor={
              <Pressable
                onPress={() => setCategoryMenuOpen(true)}
                style={[
                  styles.categorySelectBtn,
                  {borderColor: theme.colors.outline},
                ]}>
                <View>
                  <Text style={[styles.categorySelectLabel, {color: theme.colors.onSurfaceVariant}]}>Catégorie</Text>
                  <Text style={[styles.categorySelectValue, {color: theme.colors.onSurface}]}>
                    {selectedCategory?.name || 'Sélectionner une catégorie'}
                  </Text>
                </View>
                <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            }>
            {categories.map(cat => (
              <Menu.Item
                key={cat.id}
                title={cat.name}
                titleStyle={{
                  color: cat.id === categoryId ? colors.primary : theme.colors.onSurface,
                  fontWeight: cat.id === categoryId ? '800' : '500',
                }}
                onPress={() => {
                  setCategoryId(cat.id);
                  setCategoryMenuOpen(false);
                }}
              />
            ))}
          </Menu>
        </View>

        {/* Pricing & Stock Form Card */}
        <View
          style={[
            styles.formCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="currency-usd" size={18} color={colors.secondary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Valorisation & Stockage
            </Text>
          </View>

          <View style={styles.row}>
            <View style={{flex: 1, marginRight: spacing.xs}}>
              <FormTextInput
                control={control}
                name="purchase_price"
                label={`Prix d'achat HT (${getCurrencyUnit()})`}
                keyboardType="numeric"
              />
            </View>
            <View style={{flex: 1, marginLeft: spacing.xs}}>
              <FormTextInput
                control={control}
                name="price"
                label={`Prix de vente TTC (${getCurrencyUnit()})`}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Badge Marge Commerciale Dynamique */}
          {marginPercent !== null && (
            <View style={[styles.marginBadge, {backgroundColor: '#6fc6e01a', borderColor: '#6fc6e040'}]}>
              <Icon source="trending-up" size={16} color="#6fc6e0" />
              <Text style={{color: '#6fc6e0', fontWeight: '800', fontSize: 12}}>
                Marge brute estimée : +{marginPercent}%
              </Text>
            </View>
          )}

          <FormTextInput
            control={control}
            name="stock"
            label="Quantité initiale en stock"
            keyboardType="numeric"
          />
          <FormTextInput
            control={control}
            name="min_stock_threshold"
            label="Seuil d'alerte minimum"
            keyboardType="numeric"
          />

          {/* Promo Switch */}
          <View style={[styles.switchRow, {borderTopColor: theme.colors.outline}]}>
            <View style={styles.switchLeft}>
              <Icon
                source="sale"
                size={20}
                color={onPromo ? colors.warning : theme.colors.onSurfaceVariant}
              />
              <View>
                <Text style={[styles.switchTitle, {color: theme.colors.onSurface}]}>Article en promotion</Text>
                <Text style={[styles.switchSub, {color: theme.colors.onSurfaceVariant}]}>
                  Activer une remise tarifaire sur cet article
                </Text>
              </View>
            </View>
            <Switch value={onPromo} onValueChange={v => {
              setOnPromo(v);
              if (!v) setValue('promo_price', '');
            }} color={colors.primary} />
          </View>

          {/* Champ prix remisé — affiché uniquement si la promotion est activée */}
          {onPromo && (
            <View style={[styles.promoPriceContainer, {borderColor: colors.primaryBorder, backgroundColor: colors.primaryBg}]}>
              <View style={styles.promoPriceHeader}>
                <Icon source="tag-outline" size={16} color={colors.primary} />
                <Text style={[styles.promoPriceLabel, {color: colors.primary}]}>
                  Prix promotionnel
                </Text>
                {discountPercent !== null && discountPercent > 0 && (
                  <View style={[styles.discountBadge, {backgroundColor: colors.warningBg}]}>
                    <Text style={[styles.discountBadgeText, {color: colors.warning}]}>-{discountPercent}%</Text>
                  </View>
                )}
              </View>
              <FormTextInput
                control={control}
                name="promo_price"
                label={`Prix remisé (${getCurrencyUnit()})`}
                keyboardType="numeric"
              />
              <Text style={[styles.promoPriceSub, {color: theme.colors.onSurfaceVariant}]}>
                Doit être inférieur au prix de vente normal
              </Text>
            </View>
          )}
        </View>

        {/* Variantes du produit */}
        <ProductVariantsEditor value={variantOptions} onChange={setVariantOptions} />

        {/* Description Card */}
        <View
          style={[
            styles.formCard,
            {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
          ]}>
          <View style={styles.cardHeader}>
            <Icon source="text-box-outline" size={18} color={colors.purple} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>
              Notes & Spécifications
            </Text>
          </View>
          <FormTextInput
            control={control}
            name="description"
            label="Description détaillée (optionnelle)"
            multiline
          />
        </View>

        {serverError ? (
          <View style={styles.errorBox}>
            <Icon source="alert-circle-outline" size={18} color={colors.danger} />
            <HelperText type="error" style={styles.errorText}>
              {serverError}
            </HelperText>
          </View>
        ) : null}

        {/* Submit Button */}
        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={submitting}
          style={({pressed}) => [
            styles.submitBtn,
            {backgroundColor: colors.primary},
            pressed && {opacity: 0.85, transform: [{scale: 0.99}]},
            submitting && {opacity: 0.6},
          ]}>
          <Text style={[styles.submitBtnText, {color: colors.onPrimary}]}>
            {submitting
              ? 'Enregistrement en cours...'
              : isEdit
              ? 'Enregistrer les modifications'
              : 'Créer le produit'}
          </Text>
          <Icon source="check" size={20} color={colors.onPrimary} />
        </Pressable>
      </ScrollView>

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={code => {
          setValue('code', code, {shouldValidate: true});
        }}
        title="Scanner Code Produit"
        subtitle="Remplissez automatiquement le champ Code / SKU"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  inlineScanBtn: {
    position: 'absolute',
    right: 8,
    top: 14,
    padding: 6,
    borderRadius: radii.sm,
  },
  multiImageSection: {
    marginBottom: spacing.md,
  },
  multiImageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  imageSlot: {
    width: '48%',
    height: 120,
    borderRadius: radii.lg,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  gridThumb: {
    width: '100%',
    height: '100%',
  },
  mainBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0, 229, 153, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  mainBadgeText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 10,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 71, 87, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addImageSlot: {
    width: '48%',
    height: 120,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addImageText: {
    fontSize: 12,
    fontWeight: '700',
  },
  marginBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    marginVertical: spacing.xs,
  },
});
