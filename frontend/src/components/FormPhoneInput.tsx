import React from 'react';
import {Controller, Control, FieldValues, Path} from 'react-hook-form';
import {CountryPhoneInput} from './CountryPhoneInput';

interface Props<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * Champ de numéro de téléphone avec sélection de pays universelle (drapeaux, indicatifs mondiaux),
 * compatible avec react-hook-form.
 */
export function FormPhoneInput<T extends FieldValues>({
  control,
  name,
  label = 'Numéro de téléphone',
  required = false,
  disabled = false,
}: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field: {onChange, value}, fieldState: {error}}) => (
        <CountryPhoneInput
          label={label}
          value={value ?? ''}
          onChangeText={onChange}
          error={error?.message}
          required={required}
          disabled={disabled}
        />
      )}
    />
  );
}
