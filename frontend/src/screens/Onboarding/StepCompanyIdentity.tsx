// screens/onboarding/StepCompanyIdentity.tsx
import React from 'react';
import {View, StyleSheet, Pressable, Image, Platform} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {FormTextInput} from '@components/FormTextInput';
import {AvailabilityBadge} from '@components/AvailabilityBadge';
import {useUsernameAvailability} from '@hooks/useUsernameAvailability';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';
import {spacing, radii} from '@theme/theme';

interface Props {
  logoUri: string | null;
  onPickLogo: (uri: string | null) => void;
}

export function StepCompanyIdentity({logoUri, onPickLogo}: Props) {
  const {control, watch} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  const companyUsername = watch('company_username') || '';
  const availability = useUsernameAvailability(companyUsername, 'COMPANY_USERNAME');

  const pickLogo = () => {
    if (Platform.OS !== 'web') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = (e.target as HTMLInputElement)?.files?.[0];
      if (!file) return;
      if (file.size > 51200) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const img = new window.Image();
        img.onload = () => {
          const MAX = 400;
          const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
          const w = Math.round(img.width * ratio);
          const h = Math.round(img.height * ratio);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, w, h);
          onPickLogo(canvas.toDataURL('image/jpeg', 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <View>
      <FormTextInput
        control={control}
        name="company_name"
        label="Nom de l'entreprise"
        autoFocus
      />
      <FormTextInput
        control={control}
        name="company_username"
        label="Identifiant unique (optionnel)"
        autoCapitalize="none"
      />
      <AvailabilityBadge status={availability} />
      <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
        Exemple : acme_maroc. Permet d'identifier votre entreprise de façon unique.
      </Text>

      <Text style={[styles.sectionLabel, {color: theme.colors.onSurfaceVariant}]}>
        LOGO (OPTIONNEL)
      </Text>
      <Pressable
        onPress={pickLogo}
        style={({pressed}) => [
          styles.logoBox,
          {borderColor: logoUri ? theme.colors.primary : theme.colors.outline},
          pressed && {opacity: 0.85},
        ]}
      >
        {logoUri ? (
          <View style={styles.logoRow}>
            <Image source={{uri: logoUri}} style={styles.logo} resizeMode="contain" />
            <View style={{flex: 1}}>
              <Text style={[styles.logoTitle, {color: theme.colors.primary}]}>Logo chargé</Text>
              <Text style={[styles.logoSub, {color: theme.colors.onSurfaceVariant}]}>
                Appuyez pour remplacer
              </Text>
            </View>
            <Pressable onPress={() => onPickLogo(null)} style={{padding: 8}}>
              <Icon source="trash-can-outline" size={20} color="#FF4757" />
            </Pressable>
          </View>
        ) : (
          <View style={styles.logoRow}>
            <View style={[styles.logoUpload, {backgroundColor: `${theme.colors.primary}14`}]}>
              <Icon source="cloud-upload-outline" size={22} color={theme.colors.primary} />
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.logoTitle, {color: theme.colors.onSurface}]}>
                Importer un logo
              </Text>
              <Text style={[styles.logoSub, {color: theme.colors.onSurfaceVariant}]}>
                PNG, JPEG — 50 Ko max
              </Text>
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {fontSize: 12, marginTop: -6, marginBottom: spacing.md, paddingHorizontal: 4},
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: spacing.sm,
  },
  logoBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  logoRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  logo: {width: 48, height: 48, borderRadius: radii.sm},
  logoUpload: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTitle: {fontSize: 14, fontWeight: '700'},
  logoSub: {fontSize: 12, marginTop: 2},
});