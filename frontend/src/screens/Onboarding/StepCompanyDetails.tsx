// screens/onboarding/StepCompanyDetails.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import {FormPhoneInput} from '@components/FormPhoneInput';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';

export function StepCompanyDetails() {
  const {control} = useFormContext<OnboardingFormData>();
  const theme = useTheme();

  return (
    <View>
      <FormTextInput
        control={control}
        name="storefront_description"
        label="Description de l'entreprise"
        multiline
        autoFocus
      />
      <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
        Décrivez vos produits et services (500 caractères max).
      </Text>

      <FormTextInput control={control} name="sector" label="Secteur d'activité" />
      <FormPhoneInput control={control} name="contact_phone" label="Téléphone (optionnel)" />
      <FormTextInput
        control={control}
        name="contact_email"
        label="E-mail de contact (optionnel)"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <FormTextInput
        control={control}
        name="address"
        label="Adresse (optionnel)"
        multiline
      />
      <FormTextInput
        control={control}
        name="website"
        label="Site web (optionnel)"
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {fontSize: 12, marginTop: -6, marginBottom: 8, paddingHorizontal: 4},
});