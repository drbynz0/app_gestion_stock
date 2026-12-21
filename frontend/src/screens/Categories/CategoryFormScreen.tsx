import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {Text, HelperText, Icon, useTheme} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ProductsStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {categoryService} from '@api/services/productService';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {FormTextInput} from '@components/FormTextInput';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {spacing, radii, shadows} from '@theme/theme';
import {s} from './CategoryFormScreen.styles';

type Nav = NativeStackNavigationProp<ProductsStackParamList, 'CategoryForm'>;
type Rt = RouteProp<ProductsStackParamList, 'CategoryForm'>;

const schema = z.object({
  name: z.string().min(1, 'Le nom de la catégorie est requis'),
  description: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CategoryFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const isEdit = !!params?.categoryId;

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {control, handleSubmit, reset} = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {name: '', description: ''},
  });

  useEffect(() => {
    if (isEdit && params.categoryId) {
      categoryService.get(params.categoryId).then(cat => {
        reset({
          name: cat.name,
          description: cat.description ?? '',
        });
        setLoading(false);
      });
    }
  }, [isEdit, params?.categoryId, reset]);

  const onSubmit = async (values: FormData) => {
    setSubmitting(true);
    setError(null);
    try {
      if (isEdit && params.categoryId) {
        await categoryService.update(params.categoryId, {
          name: values.name.trim(),
          description: values.description?.trim(),
        });
      } else {
        await categoryService.create({
          name: values.name.trim(),
          description: values.description?.trim(),
        });
      }
      notifySuccess(isEdit ? 'Catégorie modifiée avec succès !' : 'Catégorie créée avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement de la catégorie..." />;

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top Bar */}
      <View style={[styles.topNav, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({pressed}) => [styles.navCircleBtn, pressed && {opacity: 0.7}]}>
          <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
        </Pressable>
        <Text style={[styles.navTitle, {color: theme.colors.onSurface}]}>
          {isEdit ? 'Modifier la catégorie' : 'Nouvelle Catégorie'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Form Card */}
        <View style={[styles.formCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <View style={[styles.headerIconWrap, {backgroundColor: theme.colors.primaryContainer}]}>
              <Icon source="shape-outline" size={20} color={theme.colors.primary} />
            </View>
            <View>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Détails de la catégorie</Text>
              <Text style={[styles.cardSubtitle, {color: theme.colors.onSurfaceVariant}]}>Organisation hiérarchique de votre inventaire</Text>
            </View>
          </View>

          <FormTextInput
            control={control}
            name="name"
            label="Nom de la catégorie (ex: Boissons, Quincaillerie...)"
          />

          <FormTextInput
            control={control}
            name="description"
            label="Description ou note de gestion"
            multiline
          />

          {error ? (
            <View style={styles.errorBox}>
              <Icon source="alert-circle-outline" size={18} color="#FF4757" />
              <HelperText type="error" style={styles.errorText}>
                {error}
              </HelperText>
            </View>
          ) : null}

          <Pressable
            onPress={handleSubmit(onSubmit)}
            disabled={submitting}
            style={({pressed}) => [
              styles.submitBtn,
              {backgroundColor: theme.colors.primary},
              pressed && {opacity: 0.85, transform: [{scale: 0.99}]},
              submitting && {opacity: 0.6},
            ]}>
            <Text style={[styles.submitBtnText, {color: theme.colors.onPrimary}]}>
              {submitting ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer la catégorie'}
            </Text>
            <Icon source="check" size={18} color={theme.colors.onPrimary} />
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = s;
