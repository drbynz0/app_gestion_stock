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
import {CustomersStackParamList} from '@app-types/navigation';
import {LoadingScreen} from '@components/LoadingScreen';
import {customerService} from '@api/services/customerService';
import {extractErrorMessage} from '@api/client';
import {notifySuccess} from '@utils/notifications';
import {FormTextInput} from '@components/FormTextInput';
import {FormPhoneInput} from '@components/FormPhoneInput';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {spacing, radii, shadows} from '@theme/theme';

type Nav = NativeStackNavigationProp<CustomersStackParamList, 'CustomerForm'>;
type Rt = RouteProp<CustomersStackParamList, 'CustomerForm'>;

const schema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  phone: z
    .string()
    .min(1, 'Numéro de téléphone requis')
    .refine(
      val => {
        const digits = val.replace(/\D/g, '');
        return digits.length >= 6 && digits.length <= 16;
      },
      'Numéro de téléphone invalide (6 à 16 chiffres, indicatif pays autorisé)',
    ),
  address: z.string().optional(),
  ice: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CustomerFormScreen() {
  const navigation = useNavigation<Nav>();
  const {params} = useRoute<Rt>();
  const theme = useTheme();
  const isEdit = !!params?.customerId;

  const [customerType, setCustomerType] = useState<'IND' | 'COMP'>('IND');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {control, handleSubmit, reset} = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {name: '', email: '', phone: '', address: '', ice: ''},
  });

  useEffect(() => {
    if (isEdit && params.customerId) {
      customerService.get(params.customerId).then(c => {
        reset({
          name: c.name,
          email: c.email || '',
          phone: c.phone_number,
          address: c.address || '',
          ice: c.ice || '',
        });
        setCustomerType(c.customer_type || (c.is_company ? 'COMP' : 'IND'));
        setLoading(false);
      });
    }
  }, [isEdit, params?.customerId, reset]);

  const onSubmit = async (values: FormData) => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email?.trim() ? values.email.trim() : null,
        phone_number: values.phone.trim(),
        address: values.address?.trim() || '',
        ice: customerType === 'COMP' ? values.ice?.trim() || null : null,
        is_company: customerType === 'COMP',
        customer_type: customerType,
      };

      if (isEdit && params.customerId) {
        await customerService.update(params.customerId, payload);
      } else {
        await customerService.create(payload);
      }
      notifySuccess(isEdit ? 'Client modifié avec succès !' : 'Client créé avec succès !');
      navigation.goBack();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Chargement de la fiche client..." />;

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
          {isEdit ? 'Modifier le client' : 'Nouveau Client'}
        </Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Type Toggle Tabs */}
        <View style={[styles.toggleCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <Text style={[styles.toggleLabel, {color: theme.colors.onSurfaceVariant}]}>TYPE DE CLIENT</Text>
          <View style={[styles.segmentedRow, {backgroundColor: theme.colors.surfaceVariant}]}>
            <Pressable
              onPress={() => setCustomerType('IND')}
              style={[
                styles.segmentBtn,
                customerType === 'IND' && styles.segmentBtnActive,
                customerType === 'IND' && {backgroundColor: theme.colors.primaryContainer},
              ]}>
              <Icon
                source="account"
                size={18}
                color={customerType === 'IND' ? theme.colors.primary : theme.colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.segmentText,
                  customerType === 'IND' && styles.segmentTextActive,
                  {color: customerType === 'IND' ? theme.colors.primary : theme.colors.onSurfaceVariant},
                ]}>
                Particulier
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setCustomerType('COMP')}
              style={[
                styles.segmentBtn,
                customerType === 'COMP' && styles.segmentBtnActive,
                customerType === 'COMP' && {backgroundColor: theme.colors.secondaryContainer},
              ]}>
              <Icon
                source="domain"
                size={18}
                color={customerType === 'COMP' ? theme.colors.secondary : theme.colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.segmentText,
                  customerType === 'COMP' && styles.segmentTextActiveComp,
                  {color: customerType === 'COMP' ? theme.colors.secondary : theme.colors.onSurfaceVariant},
                ]}>
                Entreprise / Société
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Identity Form Card */}
        <View style={[styles.formCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]}>
          <View style={styles.cardHeader}>
            <Icon source="card-account-details-outline" size={18} color={theme.colors.primary} />
            <Text style={[styles.cardTitle, {color: theme.colors.onSurface}]}>Coordonnées Principales</Text>
          </View>

          <FormTextInput
            control={control}
            name="name"
            label={customerType === 'COMP' ? 'Raison sociale / Société' : 'Nom & Prénom'}
          />

          <FormPhoneInput
            control={control}
            name="phone"
            label="Numéro de téléphone"
            required
          />

          <FormTextInput
            control={control}
            name="email"
            label="E-mail (Optionnel)"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {customerType === 'COMP' ? (
            <FormTextInput
              control={control}
              name="ice"
              label="Numéro ICE (Identifiant Commun de l'Entreprise)"
              keyboardType="numeric"
            />
          ) : null}

          <FormTextInput
            control={control}
            name="address"
            label="Adresse de livraison / facturation"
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
              {submitting ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer le client'}
            </Text>
            <Icon source="check" size={18} color="#051A11" />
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
  toggleCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: spacing.md,
  },
  toggleLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  segmentBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#6fc6e0',
    fontWeight: '800',
  },
  segmentTextActiveComp: {
    color: '#00D2FF',
    fontWeight: '800',
  },
  formCard: {
    backgroundColor: '#111722',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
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

