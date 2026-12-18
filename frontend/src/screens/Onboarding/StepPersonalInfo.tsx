// screens/onboarding/StepPersonalInfo.tsx
import React from 'react';
import {View} from 'react-native';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';

export function StepPersonalInfo() {
  const {control} = useFormContext<OnboardingFormData>();
  return (
    <View>
      <FormTextInput control={control} name="first_name" label="Prénom" autoFocus />
      <FormTextInput control={control} name="last_name" label="Nom" />
    </View>
  );
}