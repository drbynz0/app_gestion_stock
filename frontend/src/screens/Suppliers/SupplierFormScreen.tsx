import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {Text, HelperText, Icon, useTheme} from 'react-native-paper';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {SuppliersStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {supplierService} from '@api/services/supplierService';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {FormTextInput} from '@components/FormTextInput';
import {FormPhoneInput} from '@components/FormPhoneInput';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {spacing, radii, shadows} from '@theme/theme';

type Nav = NativeStackNavigationProp<SuppliersStackParamList, 'SupplierForm'>;
type Rt = RouteProp<SuppliersStackParamList, 'SupplierForm'>;

const schema = z.object({
  name_ent: z.string().min(1, "Le nom de l'entreprise est requis"),
  name_respo: z.string().min(1, 'Le nom du responsable est requis'),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  phone: z
    .string()
    .min(6, 'Numéro de téléphone requis')
    .refine(
      val => val.replace(/\D/g, '').length >= 6,
      'Numéro de téléphone incomplet (au moins 6 chiffres)',
    ),
  address: z.string().optional(),
  ice: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function SupplierFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const isEdit = !!params?.supplierId;

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {control, handleSubmit, reset} = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {name_ent: '', name_respo: '', email: '', phone: '', address: '', ice: ''},
  });

  useEffect(() => {
    if (isEdit && params.supplierId) {
      supplierService.get(params.supplierId).then(s => {
        reset({
          name_ent: s.name_ent,
          name_respo: s.name_respo,
          email: s.email || '',
          phone: s.phone,
          address: s.address || '',
          ice: s.ice || '',
        });
        setLoading(false);
      });
    }
  }, [isEdit, params?.supplierId, reset]);

  const onSubmit = async (values: FormData) => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name_ent: values.name_ent.trim(),
        name_respo: values.name_respo.trim(),
        email: values.email?.trim() || '',
        phone: values.phone.trim(),
        address: values.address?.trim() || '',
        ice: values.ice?.trim() || '',
        products: [],
      };

      if (isEdit && params.supplierId) {
        await supplierService.update(params.supplierId, payload);
      } else {
        await supplierService.create(payload);
      }
      notifySuccess(isEdit ? 'Fournisseur modifié avec succès !' : 'Fournisseur créé avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement de la fiche fournisseur..." />;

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
          {isEdit ? 'Modifier le fournisseur' : 'Nouveau Fournisseur'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Identity Form Card */}
        <View style={[styles.formCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <View style={styles.headerIconWrap}>
              <Icon source="truck-outline" size={20} color={theme.colors.primary} />
            </View>
            <View>
              <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Société & Représentant</Text>
              <Text style={[styles.cardSubtitle, {color: theme.colors.onSurfaceVariant}]}>Partenaire d'approvisionnement et achats</Text>
            </View>
          </View>

          <FormTextInput
            control={control}
            name="name_ent"
            label="Raison sociale du fournisseur"
          />

          <FormTextInput
            control={control}
            name="name_respo"
            label="Nom du responsable / interlocuteur"
          />

          <FormPhoneInput
            control={control}
            name="phone"
            label="Téléphone professionnel"
            required
          />

          <FormTextInput
            control={control}
            name="email"
            label="E-mail commercial (Optionnel)"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <FormTextInput
            control={control}
            name="ice"
            label="Numéro ICE de l'entreprise"
            keyboardType="numeric"
          />

          <FormTextInput
            control={control}
            name="address"
            label="Adresse de l'entrepôt / siège"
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
              {submitting ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer le fournisseur'}
            </Text>
            <Icon source="check" size={18} color={theme.colors.onPrimary} />
          </Pressable>
        </View>
      </ScrollView>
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
    paddingTop: 20,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  navCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  navTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  scrollContent: {
    padding: spacing.md,
  },
  formCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    ...shadows.card,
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
    backgroundColor: 'rgba(165, 94, 234, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
  },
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
  submitBtn: {
    height: 50,
    borderRadius: radii.md,
    backgroundColor: '#6fc6e0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.md,
    ...shadows.glowGreen,
  },
  submitBtnText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 14,
  },
});

