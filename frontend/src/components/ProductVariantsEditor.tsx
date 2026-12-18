import React, {useState} from 'react';
import {View, StyleSheet, Pressable, ScrollView} from 'react-native';
import {Text, TextInput, Icon, Chip, Button, useTheme} from 'react-native-paper';
import {ProductVariantOption, ProductVariantValue} from '@app-types/models';
import {spacing, radii} from '@theme/theme';

export const STANDARD_VARIANT_PRESETS: Array<{
  name: string;
  icon: string;
  suggestions: string[];
}> = [
  {name: 'Couleur', icon: 'palette-outline', suggestions: []},
  {name: 'Taille', icon: 'tshirt-crew-outline', suggestions: ['XS', 'S', 'M', 'L', 'XL', 'XXL']},
  {name: 'Pointure', icon: 'shoe-sneaker', suggestions: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45']},
  {name: 'Stockage', icon: 'harddisk', suggestions: ['32 Go', '64 Go', '128 Go', '256 Go', '512 Go', '1 To']},
  {name: 'RAM', icon: 'memory', suggestions: ['4 Go', '8 Go', '16 Go', '32 Go', '64 Go']},
  {name: 'Poids', icon: 'weight-kilogram', suggestions: ['250 g', '500 g', '1 kg', '2 kg', '5 kg', '10 kg']},
  {name: 'Matière', icon: 'texture-box', suggestions: ['Coton', 'Cuir', 'Métal', 'Plastique', 'Bois', 'Verre']},
  {name: 'Capacité', icon: 'cup-water', suggestions: ['250 ml', '500 ml', '1 L', '2 L', '5 L']},
];

export const DYNAMIC_COLOR_PALETTE: Array<{label: string; hex: string}> = [
  {label: 'Noir', hex: '#111827'},
  {label: 'Blanc', hex: '#F9FAFB'},
  {label: 'Gris Anthracite', hex: '#374151'},
  {label: 'Gris Clair', hex: '#9CA3AF'},
  {label: 'Argent', hex: '#CBD5E1'},
  {label: 'Rouge', hex: '#EF4444'},
  {label: 'Bordeaux', hex: '#7F1D1D'},
  {label: 'Corail', hex: '#FB7185'},
  {label: 'Rose', hex: '#EC4899'},
  {label: 'Fuchsia', hex: '#D946EF'},
  {label: 'Orange', hex: '#F97316'},
  {label: 'Ambre', hex: '#F59E0B'},
  {label: 'Jaune', hex: '#EAB308'},
  {label: 'Or', hex: '#D4AF37'},
  {label: 'Vert', hex: '#22C55E'},
  {label: 'Vert Émeraude', hex: '#10B981'},
  {label: 'Vert Menthe', hex: '#00E599'},
  {label: 'Vert Olive', hex: '#65A30D'},
  {label: 'Kaki', hex: '#78716C'},
  {label: 'Turquoise', hex: '#14B8A6'},
  {label: 'Cyan', hex: '#06B6D4'},
  {label: 'Bleu Ciel', hex: '#38BDF8'},
  {label: 'Bleu', hex: '#3B82F6'},
  {label: 'Bleu Roi', hex: '#2563EB'},
  {label: 'Bleu Marine', hex: '#1E3A8A'},
  {label: 'Indigo', hex: '#6366F1'},
  {label: 'Violet', hex: '#8B5CF6'},
  {label: 'Lavande', hex: '#C4B5FD'},
  {label: 'Marron', hex: '#78350F'},
  {label: 'Camel', hex: '#B45309'},
  {label: 'Beige', hex: '#D6D3D1'},
  {label: 'Crème', hex: '#FEF3C7'},
];

interface Props {
  value: ProductVariantOption[];
  onChange: (next: ProductVariantOption[]) => void;
}

export function ProductVariantsEditor({value, onChange}: Props) {
  const theme = useTheme();
  const [selectedPreset, setSelectedPreset] = useState<string>('Couleur');
  const [customVariantName, setCustomVariantName] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [colorSearch, setColorSearch] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#3B82F6');
  const [customColorName, setCustomColorName] = useState('');

  const activeVariantName =
    selectedPreset === '__custom__' ? customVariantName.trim() : selectedPreset;
  const isColorMode = activeVariantName.toLowerCase() === 'couleur';
  const presetMeta = STANDARD_VARIANT_PRESETS.find(p => p.name === activeVariantName);

  const addValueToVariant = (variantName: string, item: ProductVariantValue) => {
    const cleanName = variantName.trim();
    const cleanLabel = item.label.trim();
    if (!cleanName || !cleanLabel) return;

    const existingIdx = value.findIndex(
      v => v.name.toLowerCase() === cleanName.toLowerCase(),
    );
    if (existingIdx === -1) {
      onChange([...value, {name: cleanName, values: [item]}]);
      return;
    }

    const current = value[existingIdx];
    const alreadyExists = current.values.some(
      v => v.label.toLowerCase() === cleanLabel.toLowerCase(),
    );
    if (alreadyExists) return;

    const updated = [...value];
    updated[existingIdx] = {
      ...current,
      values: [...current.values, item],
    };
    onChange(updated);
  };

  const removeValueFromVariant = (variantName: string, label: string) => {
    const updated = value
      .map(v => {
        if (v.name !== variantName) return v;
        return {
          ...v,
          values: v.values.filter(item => item.label !== label),
        };
      })
      .filter(v => v.values.length > 0);
    onChange(updated);
  };

  const removeVariant = (variantName: string) => {
    onChange(value.filter(v => v.name !== variantName));
  };

  const filteredColors = colorSearch.trim()
    ? DYNAMIC_COLOR_PALETTE.filter(c =>
        c.label.toLowerCase().includes(colorSearch.toLowerCase().trim()),
      )
    : DYNAMIC_COLOR_PALETTE;

  const activeGroup = value.find(
    v => v.name.toLowerCase() === activeVariantName.toLowerCase(),
  );

  return (
    <View
      style={[
        styles.card,
        {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline},
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, {backgroundColor: 'rgba(111, 198, 224, 0.14)'}]}>
          <Icon source="tune-variant" size={20} color="#6fc6e0" />
        </View>
        <View style={{flex: 1}}>
          <Text style={[styles.title, {color: theme.colors.onSurface}]}>
            Variantes du produit (optionnel)
          </Text>
          <Text style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
            Couleur, taille, pointure, stockage, poids…
          </Text>
        </View>
      </View>

      {/* 1. Choix de la variante */}
      <Text style={[styles.sectionLabel, {color: theme.colors.onSurfaceVariant}]}>
        1. Choisir le type de variante
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetRow}>
        {STANDARD_VARIANT_PRESETS.map(preset => {
          const active = selectedPreset === preset.name;
          return (
            <Chip
              key={preset.name}
              icon={preset.icon}
              selected={active}
              onPress={() => setSelectedPreset(preset.name)}
              showSelectedCheck={false}
              style={[
                styles.presetChip,
                active && {
                  backgroundColor: 'rgba(111, 198, 224, 0.16)',
                  borderColor: '#6fc6e0',
                },
              ]}
              textStyle={active ? {color: '#6fc6e0', fontWeight: '800'} : undefined}>
              {preset.name}
            </Chip>
          );
        })}
        <Chip
          icon="plus"
          selected={selectedPreset === '__custom__'}
          onPress={() => setSelectedPreset('__custom__')}
          showSelectedCheck={false}
          style={[
            styles.presetChip,
            selectedPreset === '__custom__' && {
              backgroundColor: 'rgba(165, 94, 234, 0.16)',
              borderColor: '#A55EEA',
            },
          ]}>
          Autre
        </Chip>
      </ScrollView>

      {selectedPreset === '__custom__' && (
        <TextInput
          mode="outlined"
          dense
          label="Nom de la variante personnalisée"
          placeholder="Ex: Puissance, Longueur, Modèle..."
          value={customVariantName}
          onChangeText={setCustomVariantName}
          style={{marginBottom: spacing.sm}}
        />
      )}

      {/* 2. Dispositif dynamique de valeurs */}
      {activeVariantName ? (
        <View style={styles.valueBox}>
          <Text style={[styles.sectionLabel, {color: theme.colors.onSurfaceVariant}]}>
            2. Ajouter des valeurs pour « {activeVariantName} »
          </Text>

          {isColorMode ? (
            <View>
              <TextInput
                mode="outlined"
                dense
                label="Rechercher une couleur (ex: Bleu, Vert, Or...)"
                value={colorSearch}
                onChangeText={setColorSearch}
                left={<TextInput.Icon icon="magnify" />}
                style={{marginBottom: spacing.sm}}
              />
              <View style={styles.colorGrid}>
                {filteredColors.map(color => {
                  const selected = activeGroup?.values.some(
                    v => v.label.toLowerCase() === color.label.toLowerCase(),
                  );
                  return (
                    <Pressable
                      key={color.label}
                      onPress={() => {
                        if (selected) {
                          removeValueFromVariant('Couleur', color.label);
                        } else {
                          addValueToVariant('Couleur', {
                            label: color.label,
                            hex: color.hex,
                          });
                        }
                      }}
                      style={[
                        styles.colorPill,
                        {
                          borderColor: selected ? '#00E599' : theme.colors.outline,
                          backgroundColor: selected
                            ? 'rgba(0, 229, 153, 0.12)'
                            : theme.colors.surfaceVariant,
                        },
                      ]}>
                      <View
                        style={[
                          styles.colorDot,
                          {
                            backgroundColor: color.hex,
                            borderColor: 'rgba(255,255,255,0.3)',
                          },
                        ]}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: selected ? '800' : '600',
                          color: theme.colors.onSurface,
                        }}>
                        {color.label}
                      </Text>
                      {selected ? (
                        <Icon source="check" size={13} color="#00E599" />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {/* Couleur personnalisée dynamique (nom + code hex) */}
              <Text
                style={[
                  styles.sectionLabel,
                  {color: theme.colors.onSurfaceVariant, marginTop: spacing.sm},
                ]}>
                Ou créer une couleur personnalisée :
              </Text>
              <View style={styles.customColorRow}>
                <View
                  style={[
                    styles.previewSwatch,
                    {
                      backgroundColor: /^#[0-9A-Fa-f]{3,6}$/.test(customColorHex)
                        ? customColorHex
                        : '#3B82F6',
                    },
                  ]}
                />
                <TextInput
                  mode="outlined"
                  dense
                  label="Nom (ex: Titane)"
                  value={customColorName}
                  onChangeText={setCustomColorName}
                  style={{flex: 1.4}}
                />
                <TextInput
                  mode="outlined"
                  dense
                  label="Hex"
                  value={customColorHex}
                  onChangeText={setCustomColorHex}
                  style={{flex: 1}}
                />
                <Button
                  mode="contained-tonal"
                  compact
                  onPress={() => {
                    if (!customColorName.trim()) return;
                    const hex = /^#[0-9A-Fa-f]{3,6}$/.test(customColorHex.trim())
                      ? customColorHex.trim()
                      : '#6fc6e0';
                    addValueToVariant('Couleur', {
                      label: customColorName.trim(),
                      hex,
                    });
                    setCustomColorName('');
                  }}>
                  Ajouter
                </Button>
              </View>
            </View>
          ) : (
            <View>
              {presetMeta && presetMeta.suggestions.length > 0 && (
                <View style={styles.suggestionsWrap}>
                  {presetMeta.suggestions.map(s => {
                    const selected = activeGroup?.values.some(
                      v => v.label.toLowerCase() === s.toLowerCase(),
                    );
                    return (
                      <Chip
                        key={s}
                        selected={selected}
                        onPress={() => {
                          if (selected) removeValueFromVariant(activeVariantName, s);
                          else addValueToVariant(activeVariantName, {label: s});
                        }}
                        style={styles.suggestionChip}>
                        {s}
                      </Chip>
                    );
                  })}
                </View>
              )}
              <View style={styles.addRow}>
                <TextInput
                  mode="outlined"
                  dense
                  label={`Ajouter une valeur (${activeVariantName})`}
                  placeholder="Saisir et appuyer sur Ajouter..."
                  value={valueInput}
                  onChangeText={setValueInput}
                  onSubmitEditing={() => {
                    if (!valueInput.trim()) return;
                    addValueToVariant(activeVariantName, {label: valueInput.trim()});
                    setValueInput('');
                  }}
                  style={{flex: 1}}
                />
                <Button
                  mode="contained-tonal"
                  onPress={() => {
                    if (!valueInput.trim()) return;
                    addValueToVariant(activeVariantName, {label: valueInput.trim()});
                    setValueInput('');
                  }}>
                  Ajouter
                </Button>
              </View>
            </View>
          )}
        </View>
      ) : null}

      {/* 3. Récapitulatif des variantes ajoutées */}
      {value.length > 0 && (
        <View style={[styles.summaryWrap, {borderTopColor: theme.colors.outline}]}>
          <Text style={[styles.sectionLabel, {color: theme.colors.onSurface}]}>
            Variantes configurées ({value.length})
          </Text>
          {value.map(group => (
            <View
              key={group.name}
              style={[
                styles.groupBox,
                {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline},
              ]}>
              <View style={styles.groupHeader}>
                <Text style={{fontWeight: '800', color: theme.colors.onSurface, fontSize: 13}}>
                  {group.name} ({group.values.length})
                </Text>
                <Pressable onPress={() => removeVariant(group.name)}>
                  <Icon source="trash-can-outline" size={17} color="#FF4757" />
                </Pressable>
              </View>
              <View style={styles.groupChips}>
                {group.values.map(val => (
                  <Chip
                    key={val.label}
                    onClose={() => removeValueFromVariant(group.name, val.label)}
                    avatar={
                      val.hex ? (
                        <View style={[styles.chipDot, {backgroundColor: val.hex}]} />
                      ) : undefined
                    }
                    style={{height: 30}}>
                    {val.label}
                  </Chip>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {fontWeight: '800', fontSize: 15},
  subtitle: {fontSize: 11, marginTop: 1},
  sectionLabel: {fontSize: 11, fontWeight: '700', marginBottom: 6},
  presetRow: {gap: 6, paddingBottom: spacing.sm},
  presetChip: {borderRadius: radii.pill},
  valueBox: {marginTop: spacing.xs},
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  colorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  customColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.sm,
  },
  suggestionChip: {borderRadius: radii.pill},
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryWrap: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  groupBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  groupChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
