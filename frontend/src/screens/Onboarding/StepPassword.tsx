// screens/onboarding/StepPassword.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import {PasswordStrength} from '@components/PasswordStrength';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';

export function StepPassword() {
  const {control, watch} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  const password = watch('password') || '';

  return (
    <View>
      <FormTextInput
        control={control}
        name="password"
        label="Mot de passe"
        secureTextEntry
        autoFocus
      />
      <PasswordStrength value={password} />
      <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
        Minimum 6 caractères. Un mélange de lettres, chiffres et symboles est recommandé.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {fontSize: 12, marginTop: 4, paddingHorizontal: 4, lineHeight: 18},
});