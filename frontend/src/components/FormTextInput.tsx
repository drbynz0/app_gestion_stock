import React from 'react';
import {Controller, Control, FieldValues, Path} from 'react-hook-form';
import {TextInput, HelperText} from 'react-native-paper';
import {View} from 'react-native';

interface Props<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  autoFocus?: boolean;
  right?: React.ReactNode;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

/** Champ de formulaire connecté à react-hook-form, avec affichage d'erreur intégré. */
export function FormTextInput<T extends FieldValues>({
  control,
  name,
  label,
  autoFocus,
  right,
  secureTextEntry,
  keyboardType = 'default',
  multiline,
  autoCapitalize,
}: Props<T>) {

  return (
    <Controller
      control={control}
      name={name}
      render={({field: {onChange, onBlur, value}, fieldState: {error}}) => (
        <View style={{marginBottom: 12}}>
          <TextInput
            mode="outlined"
            label={label}
            autoFocus={autoFocus}
            right={right}
            accessibilityLabel={label}
            accessibilityHint={error?.message ? `Erreur : ${error.message}` : undefined}
            value={value ?? ''}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            multiline={multiline}
            autoCapitalize={autoCapitalize}
            autoCorrect={keyboardType === 'default' && !secureTextEntry && autoCapitalize !== 'none' && autoCapitalize !== 'characters'}
            error={!!error}
          />

          {error ? <HelperText type="error">{error.message}</HelperText> : null}
        </View>
      )}
    />
  );
}
