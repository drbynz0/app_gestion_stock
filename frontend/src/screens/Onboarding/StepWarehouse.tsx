// screens/onboarding/StepWarehouse.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';
import {spacing, radii} from '@theme/theme';

export function StepWarehouse() {
  const {control} = useFormContext<OnboardingFormData>();
  const theme = useTheme();

  return (
    <View>
      <FormTextInput
        control={control}
        name="warehouse_name"
        label="Nom de l'entrepôt initial"
        autoFocus
      />

      <View style={[styles.infoBox, {backgroundColor: `${theme.colors.primary}0F`}]}>
        <Icon source="check-decagram" size={20} color={theme.colors.primary} />
        <View style={{flex: 1}}>
          <Text style={[styles.infoTitle, {color: theme.colors.primary}]}>
            Dépôt initial sécurisé
          </Text>
          <Text style={[styles.infoSub, {color: theme.colors.onSurfaceVariant}]}>
            Un emplacement par défaut (LOC-A1) sera créé automatiquement pour vos premiers
            mouvements de stock.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoBox: {
    flexDirection: 'row',
    gap: 12,
    padding: spacing.md,
    borderRadius: radii.lg,
    marginTop: spacing.md,
  },
  infoTitle: {fontWeight: '800', fontSize: 13},
  infoSub: {fontSize: 12, marginTop: 2, lineHeight: 17},
});