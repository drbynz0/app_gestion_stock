// screens/onboarding/StepUsername.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import {AvailabilityBadge} from '@components/AvailabilityBadge';
import {useUsernameAvailability} from '@hooks/useUsernameAvailability';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';

export function StepUsername() {
  const {control, watch} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  const username = watch('username') || '';
  const status = useUsernameAvailability(username);

  return (
    <View>
      <FormTextInput
        control={control}
        name="username"
        label="Nom d'utilisateur"
        autoCapitalize="none"
        autoFocus
        right={
          status === 'checking' ? (
            <Text style={{color: theme.colors.onSurfaceVariant, fontSize: 12}}>…</Text>
          ) : undefined
        }
      />
      <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
        3 caractères minimum · minuscules, chiffres, @ et _
      </Text>

      <AvailabilityBadge status={status} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {fontSize: 12, marginTop: -6, marginBottom: 8, paddingHorizontal: 4},
});