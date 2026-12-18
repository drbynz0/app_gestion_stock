// screens/onboarding/StepEmail.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';

export function StepEmail() {
  const {control} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  return (
    <View>
      <FormTextInput
        control={control}
        name="email"
        label="Adresse e-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoFocus
      />
      <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
        Un code à 6 chiffres vous sera envoyé pour confirmer que cette adresse vous appartient.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {fontSize: 12, marginTop: -6, paddingHorizontal: 4, lineHeight: 18},
});