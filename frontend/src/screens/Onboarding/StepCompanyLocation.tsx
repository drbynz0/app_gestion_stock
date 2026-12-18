import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Icon, Menu, Text, TextInput, useTheme} from 'react-native-paper';
import {useFormContext} from 'react-hook-form';
import {cities as moroccoCities} from 'morocco-cities';
import comorosData from '../../data/comorosLocations.json';
import type {OnboardingFormData} from '../Auth/CompanyOnboardingScreen';
import {radii, spacing} from '@theme/theme';

type CountryCode = 'KM' | 'FR' | 'MA';

interface LocationOption {
  id: string;
  city: string;
  region: string;
  island: string;
  label: string;
  searchText: string;
}

interface FranceCommune {
  nom: string;
  code: string;
  departement: {nom: string};
  region: {nom: string};
}

const COUNTRIES: Array<{code: CountryCode; name: string; flag: string}> = [
  {code: 'KM', name: 'Comores', flag: '🇰🇲'},
  {code: 'FR', name: 'France', flag: '🇫🇷'},
  {code: 'MA', name: 'Maroc', flag: '🇲🇦'},
];

const comorosLocations: LocationOption[] = comorosData.locations.map(
  (location, index) => ({
    id: `KM-${index}-${location.city}-${location.region}`,
    city: location.city,
    region: location.region,
    island: location.island,
    label: `${location.city} - ${location.region}`,
    searchText: `${location.city} ${location.region} ${location.island}`,
  }),
);

const moroccoLocationOptions: LocationOption[] = moroccoCities.map(location => ({
  id: `MA-${location.id}-${location.region_number}`,
  city: location.name,
  region: location.region_name,
  island: '',
  label: `${location.name} - ${location.region_name}`,
  searchText: `${location.name} ${location.region_name}`,
}));

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function StepCompanyLocation() {
  const {clearErrors, setValue, watch, formState: {errors}} = useFormContext<OnboardingFormData>();
  const theme = useTheme();
  const country = watch('country') as CountryCode | '';
  const currentCity = watch('city');
  const currentRegion = watch('region');
  const currentIsland = watch('island');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<LocationOption | null>(() =>
    currentCity && currentRegion
      ? {
          id: `${country}-${currentCity}-${currentRegion}`,
          city: currentCity,
          region: currentRegion,
          island: currentIsland || '',
          label: `${currentCity} - ${currentRegion}`,
          searchText: '',
        }
      : null,
  );
  const [franceResults, setFranceResults] = useState<LocationOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [countryMenuVisible, setCountryMenuVisible] = useState(false);

  useEffect(() => {
    setLoading(false);
    if (country !== 'FR' || normalizeSearch(search).length < 2) {
      setFranceResults([]);
      setLoading(false);
      setSearchError(null);
      return;
    }

    setFranceResults([]);
    setLoading(false);
    setSearchError(null);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams({
          nom: search.trim(),
          fields: 'nom,code,departement,region',
          boost: 'population',
          limit: '12',
        });
        const response = await fetch(
          `https://geo.api.gouv.fr/communes?${params.toString()}`,
          {signal: controller.signal},
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const communes = (await response.json()) as FranceCommune[];
        setFranceResults(
          communes.map(commune => ({
            id: `FR-${commune.code}`,
            city: commune.nom,
            region: commune.region.nom,
            island: '',
            label: `${commune.nom} - ${commune.region.nom}`,
            searchText: `${commune.nom} ${commune.departement.nom} ${commune.region.nom}`,
          })),
        );
      } catch {
        if (!controller.signal.aborted) {
          setFranceResults([]);
          setSearchError('La recherche des communes françaises est momentanément indisponible.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [country, search]);

  const localResults = useMemo(() => {
    const query = normalizeSearch(search);
    const options =
      country === 'KM'
        ? comorosLocations
        : country === 'MA'
          ? moroccoLocationOptions
          : [];
    if (query.length < 2) return [];
    return options
      .filter(option => normalizeSearch(option.searchText).includes(query))
      .slice(0, 12);
  }, [country, search]);

  const results = country === 'FR' ? franceResults : localResults;
  const selectedCountry = COUNTRIES.find(item => item.code === country);

  const selectCountry = (code: CountryCode) => {
    setValue('country', code);
    setValue('city', '');
    setValue('region', '');
    setValue('island', '');
    setSelected(null);
    setSearch('');
    setFranceResults([]);
    setSearchError(null);
    clearErrors(['country', 'city', 'region']);
  };

  const selectLocation = (location: LocationOption) => {
    setSelected(location);
    clearErrors(['city', 'region']);
    setValue('city', location.city, {shouldValidate: true});
    setValue('region', location.region, {shouldValidate: true});
    setValue('island', location.island, {shouldValidate: true});
  };

  return (
    <View>
      <Text style={[styles.label, {color: theme.colors.onSurface}]}>Pays de l'entreprise</Text>
      <Menu
        visible={countryMenuVisible}
        onDismiss={() => setCountryMenuVisible(false)}
        anchor={
          <Pressable
            onPress={() => setCountryMenuVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={selectedCountry
              ? `Pays : ${selectedCountry.name}`
              : 'Sélectionner le pays'}
            accessibilityState={{expanded: countryMenuVisible}}
            style={[
              styles.countrySelect,
              {borderColor: errors.country ? theme.colors.error : theme.colors.outline},
            ]}
          >
            <Text style={{color: selectedCountry ? theme.colors.onSurface : theme.colors.onSurfaceVariant}}>
              {selectedCountry ? `${selectedCountry.flag}  ${selectedCountry.name}` : 'Sélectionner un pays'}
            </Text>
            <Icon source="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
          </Pressable>
        }
      >
        {COUNTRIES.map(item => (
          <Menu.Item
            key={item.code}
            title={`${item.flag}  ${item.name}`}
            onPress={() => {
              selectCountry(item.code);
              setCountryMenuVisible(false);
            }}
            trailingIcon={country === item.code ? 'check' : undefined}
          />
        ))}
      </Menu>
      {errors.country?.message ? (
        <Text style={[styles.error, {color: theme.colors.error}]}>{errors.country.message}</Text>
      ) : null}

      {country ? (
        <>
          <TextInput
            mode="outlined"
            label={country === 'FR' ? 'Rechercher une commune' : 'Rechercher une ville'}
            value={search}
            onChangeText={value => {
              setSelected(null);
              setValue('city', '');
              setValue('region', '');
              setValue('island', '');
              clearErrors(['city', 'region']);
              setSearch(value);
            }}
            autoCapitalize="words"
            autoCorrect={false}
            accessibilityLabel="Rechercher une ville ou région"
          />
          {errors.city?.message ? (
            <Text style={[styles.error, {color: theme.colors.error}]}>{errors.city.message}</Text>
          ) : null}
          {errors.region?.message ? (
            <Text style={[styles.error, {color: theme.colors.error}]}>{errors.region.message}</Text>
          ) : null}
          <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
            {country === 'FR'
              ? 'La recherche française utilise les données de l’API officielle geo.api.gouv.fr.'
              : 'Saisissez au moins 2 caractères pour afficher les résultats.'}
          </Text>

          {loading ? (
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" />
              <Text style={[styles.statusText, {color: theme.colors.onSurfaceVariant}]}>
                Recherche en cours…
              </Text>
            </View>
          ) : null}
          {searchError ? (
            <Text accessibilityRole="alert" style={[styles.error, {color: theme.colors.error}]}>
              {searchError}
            </Text>
          ) : null}

          {selected ? (
            <View
              style={[
                styles.selectedCard,
                {backgroundColor: theme.colors.primaryContainer},
              ]}
            >
              <Text style={[styles.selectedTitle, {color: theme.colors.onPrimaryContainer}]}>
                {selected.label}
              </Text>
              {selected.island ? (
                <Text style={[styles.islandText, {color: theme.colors.onPrimaryContainer}]}>
                  Île : {selected.island}
                </Text>
              ) : null}
            </View>
          ) : null}

          {!selected && normalizeSearch(search).length >= 2 && results.length > 0 ? (
            <ScrollView
              style={styles.results}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {results.map(location => (
                <Pressable
                  key={location.id}
                  onPress={() => selectLocation(location)}
                  accessibilityRole="button"
                  style={({pressed}) => [
                    styles.resultRow,
                    {borderBottomColor: theme.colors.outlineVariant},
                    pressed && {backgroundColor: theme.colors.surfaceVariant},
                  ]}
                >
                  <Text style={[styles.resultLabel, {color: theme.colors.onSurface}]}>
                    {location.label}
                  </Text>
                  {location.island ? (
                    <Text style={[styles.islandText, {color: theme.colors.onSurfaceVariant}]}>
                      {location.island}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {!selected &&
          normalizeSearch(search).length >= 2 &&
          !loading &&
          !searchError &&
          results.length === 0 ? (
            <Text style={[styles.empty, {color: theme.colors.onSurfaceVariant}]}>
              Aucune ville trouvée. Vérifiez l’orthographe ou essayez un autre nom.
            </Text>
          ) : null}
        </>
      ) : (
        <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>
          Sélectionnez un pays pour rechercher une localité.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {fontSize: 14, fontWeight: '700', marginBottom: spacing.sm},
  countrySelect: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  hint: {fontSize: 12, lineHeight: 18, marginTop: spacing.xs, marginBottom: spacing.sm},
  statusRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm},
  statusText: {fontSize: 13},
  error: {fontSize: 13, marginBottom: spacing.sm},
  selectedCard: {padding: spacing.md, borderRadius: radii.md, marginVertical: spacing.sm},
  selectedTitle: {fontWeight: '700'},
  islandText: {fontSize: 12, marginTop: 3},
  results: {maxHeight: 260, borderRadius: radii.md},
  resultLabel: {fontWeight: '600'},
  resultRow: {paddingVertical: 11, paddingHorizontal: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth},
  empty: {fontSize: 13, paddingVertical: spacing.sm},
});
