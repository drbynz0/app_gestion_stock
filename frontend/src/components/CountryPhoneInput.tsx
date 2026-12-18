import React, {useState, useMemo, useEffect} from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import {Text, TextInput, HelperText, Icon, useTheme} from 'react-native-paper';
import {
  COUNTRIES,
  CountryItem,
  DEFAULT_COUNTRY,
  parsePhoneNumber,
  buildInternationalNumber,
} from '../utils/countries';
import {spacing, radii} from '@theme/theme';

export interface CountryPhoneInputProps {
  value?: string;
  onChangeText?: (fullNumber: string) => void;
  label?: string;
  error?: string | boolean;
  disabled?: boolean;
  required?: boolean;
}

export function CountryPhoneInput({
  value = '',
  onChangeText,
  label = 'Numéro de téléphone',
  error,
  disabled = false,
  required = false,
}: CountryPhoneInputProps) {
  const theme = useTheme();

  // Décomposition initiale
  const initial = useMemo(() => parsePhoneNumber(value, DEFAULT_COUNTRY), [value]);
  const [selectedCountry, setSelectedCountry] = useState<CountryItem>(initial.country);
  const [nationalNumber, setNationalNumber] = useState<string>(initial.nationalNumber);

  // Synchronisation si la prop `value` externe change
  useEffect(() => {
    if (value !== undefined) {
      const parsed = parsePhoneNumber(value, selectedCountry);
      setSelectedCountry(parsed.country);
      setNationalNumber(parsed.nationalNumber);
    }
  }, [selectedCountry, value]);

  // Modal de sélection pays
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const handleSelectCountry = (country: CountryItem) => {
    setSelectedCountry(country);
    setModalVisible(false);
    setSearchQuery('');
    if (onChangeText) {
      const full = buildInternationalNumber(country, nationalNumber);
      onChangeText(full);
    }
  };

  const handleNationalChange = (text: string) => {
    setNationalNumber(text);
    if (onChangeText) {
      const full = buildInternationalNumber(selectedCountry, text);
      onChangeText(full);
    }
  };

  const errorMessage = typeof error === 'string' ? error : undefined;
  const isError = Boolean(error);

  return (
    <View style={styles.container}>
      {/* Label au-dessus */}
      <Text style={[styles.fieldLabel, {color: theme.colors.onSurfaceVariant}, isError && {color: theme.colors.error}]}>
        {label} {required ? '*' : ''}
      </Text>

      {/* Row : Sélecteur d'indicatif pays + Champ numéro national */}
      <View style={styles.inputRow}>
        {/* Bouton sélecteur de pays */}
        <Pressable
          disabled={disabled}
          onPress={() => setModalVisible(true)}
          style={({pressed}) => [
            styles.countryPickerBtn,
            {backgroundColor: theme.colors.surfaceVariant, borderColor: isError ? theme.colors.error : theme.colors.outline},
            isError && styles.errorBorder,
            pressed && {opacity: 0.8},
          ]}>
          <Text style={styles.flagText}>{selectedCountry.flag}</Text>
          <Text style={[styles.dialCodeText, {color: theme.colors.onSurface}]}>{selectedCountry.dialCode}</Text>
          <Icon source="chevron-down" size={14} color={theme.colors.onSurfaceVariant} />
        </Pressable>

        {/* Input numéro */}
        <View style={styles.numberInputWrap}>
          <TextInput
            mode="outlined"
            placeholder="6 12 34 56 78"
            value={nationalNumber}
            onChangeText={handleNationalChange}
            keyboardType="phone-pad"
            disabled={disabled}
            error={isError}
            style={[styles.textInput, {backgroundColor: theme.colors.surface}]}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
            textColor={theme.colors.onSurface}
          />
        </View>
      </View>

      {/* Message d'erreur éventuel */}
      {errorMessage ? (
        <HelperText type="error" visible style={styles.helperText}>
          {errorMessage}
        </HelperText>
      ) : null}

      {/* Modal de sélection de tous les pays */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, {backgroundColor: theme.colors.surface}]}>
            {/* Header Modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Icon source="earth" size={20} color={theme.colors.primary} />
                <Text style={[styles.modalTitle, {color: theme.colors.onSurface}]}>Choisir un pays</Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={[styles.closeBtn, {backgroundColor: theme.colors.surfaceVariant}]}>
                <Icon source="close" size={18} color={theme.colors.onSurface} />
              </Pressable>
            </View>

            {/* Barre de recherche dans le modal */}
            <View style={styles.searchWrap}>
              <TextInput
                mode="outlined"
                placeholder="Rechercher par pays ou indicatif (ex: +33, Maroc)..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus={Platform.OS !== 'web'}
                style={[styles.searchInput, {backgroundColor: theme.colors.surface}]}
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.onSurface}
                left={<TextInput.Icon icon="magnify" color={theme.colors.onSurfaceVariant} />}
              />
            </View>

            {/* Liste des pays */}
            <FlatList
              data={filteredCountries}
              keyExtractor={item => item.code}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{paddingBottom: 20}}
              renderItem={({item}) => {
                const isSelected = item.code === selectedCountry.code;
                return (
                  <Pressable
                    onPress={() => handleSelectCountry(item)}
                    style={({pressed}) => [
                      styles.countryItemRow,
                      {borderBottomColor: theme.colors.outlineVariant},
                      isSelected && [styles.countryItemRowActive, {backgroundColor: theme.colors.primaryContainer}],
                      pressed && {opacity: 0.75},
                    ]}>
                    <Text style={styles.itemFlag}>{item.flag}</Text>
                    <Text style={[styles.itemName, {color: theme.colors.onSurface}]}>{item.name}</Text>
                    <View style={[styles.itemDialBadge, {backgroundColor: theme.colors.surfaceVariant}]}>
                      <Text style={[styles.itemDialText, {color: theme.colors.onSurfaceVariant}, isSelected && {color: theme.colors.primary}]}>
                        {item.dialCode}
                      </Text>
                    </View>
                    {isSelected && (
                      <Icon source="check" size={16} color={theme.colors.primary} />
                    )}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radii.sm,
    gap: 6,
  },
  flagText: {
    fontSize: 18,
  },
  dialCodeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  numberInputWrap: {
    flex: 1,
  },
  textInput: {
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    fontSize: 14,
  },
  errorBorder: {
    borderColor: '#FF4757',
  },
  helperText: {
    paddingHorizontal: 0,
    marginTop: 2,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    height: 44,
    fontSize: 13,
  },
  countryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
    gap: 12,
  },
  countryItemRowActive: {
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
  },
  itemFlag: {
    fontSize: 22,
  },
  itemName: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  itemDialBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  itemDialText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '700',
    fontSize: 12,
  },
});
