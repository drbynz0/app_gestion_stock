// screens/onboarding/StepReview.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';
import {spacing, radii} from '@theme/theme';

interface Props {
  logoUri: string | null;
  emailVerified: boolean;
}

export function StepReview({emailVerified}: Props) {
  const {getValues} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  const v = getValues();
  const countryNames: Record<string, string> = {
    KM: 'Comores',
    FR: 'France',
    MA: 'Maroc',
  };

  const rows: Array<[string, string]> = [
    ['Administrateur', `${v.first_name} ${v.last_name}`],
    ['Nom d\u2019utilisateur', v.username],
    ['E-mail', v.email],
    ['Entreprise', v.company_name],
    [
      'Localisation',
      `${countryNames[v.country] || v.country} · ${v.city} - ${v.region}${v.island ? ` (${v.island})` : ''}`,
    ],
    ['Entrepôt initial', v.warehouse_name],
  ];

  return (
    <View>
      <View style={[styles.card, {backgroundColor: theme.colors.surfaceVariant}]}>
        {rows.map(([k, val], idx) => (
          <View
            key={k}
            style={[
              styles.row,
              idx < rows.length - 1 && {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline},
            ]}
          >
            <Text style={[styles.k, {color: theme.colors.onSurfaceVariant}]}>{k}</Text>
            <Text style={[styles.v, {color: theme.colors.onSurface}]} numberOfLines={1}>
              {val || '—'}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.verifyRow, {backgroundColor: emailVerified ? `${theme.colors.primary}12` : theme.colors.errorContainer}]}>
        <Icon
          source={emailVerified ? 'check-circle' : 'alert-circle-outline'}
          size={18}
          color={emailVerified ? theme.colors.primary : theme.colors.error}
        />
        <Text style={{color: emailVerified ? theme.colors.primary : theme.colors.error, fontSize: 13, fontWeight: '600', flex: 1}}>
          {emailVerified ? 'Adresse e-mail vérifiée' : 'E-mail non vérifié'}
        </Text>
      </View>

      <Text style={[styles.note, {color: theme.colors.onSurfaceVariant}]}>
        En créant votre entreprise, vous obtenez un espace isolé et sécurisé avec toutes les
        fonctionnalités de gestion de stock et de boutique.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md},
  row: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, gap: 16},
  k: {fontSize: 13},
  v: {fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right'},
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.sm,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  note: {fontSize: 12, lineHeight: 18},
});