// screens/onboarding/components/OtpInput.tsx
import React, {useRef, useState} from 'react';
import {View, TextInput, StyleSheet} from 'react-native';
import {useTheme} from 'react-native-paper';
import {spacing} from '@theme/theme';

interface Props {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  onComplete?: (value: string) => void;
  disabled?: boolean;
}

export function OtpInput({value, onChange, length = 6, onComplete, disabled = false}: Props) {
  const theme = useTheme();
  const refs = useRef<Array<TextInput | null>>([]);
  const [rowWidth, setRowWidth] = useState(0);
  const gap = rowWidth > 0 && rowWidth < 360 ? spacing.xs : spacing.sm;
  const cellWidth =
    rowWidth > 0
      ? Math.min(56, (rowWidth - gap * (length - 1)) / length)
      : 0;

  const handleChange = (text: string, idx: number) => {
    const digits = text.replace(/\D/g, '');
    if (!digits) {
      const next = value.split('');
      if (text === '') {
        next[idx] = '';
        onChange(next.join(''));
      }
      return;
    }

    // Si plusieurs chiffres collés (ex: paste), répartir
    const current = value.split('');
    digits.split('').forEach((d, i) => {
      if (idx + i < length) current[idx + i] = d;
    });
    const nextValue = current.join('').slice(0, length);
    onChange(nextValue);

    const nextIndex = Math.min(idx + digits.length, length - 1);
    refs.current[nextIndex]?.focus();

    if (nextValue.length === length) onComplete?.(nextValue);
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !value[idx] && idx > 0) {
      const next = value.split('');
      next[idx - 1] = '';
      onChange(next.join(''));
      refs.current[idx - 1]?.focus();
    }
  };

  return (
    <View
      style={[styles.row, {columnGap: gap}]}
      onLayout={event => setRowWidth(event.nativeEvent.layout.width)}
    >
      {Array.from({length}).map((_, idx) => {
        const char = value[idx] || '';
        const responsiveCellWidth = cellWidth || undefined;
        return (
          <TextInput
            key={idx}
            ref={r => {
              refs.current[idx] = r;
            }}
            value={char}
            editable={!disabled}
            onChangeText={t => handleChange(t, idx)}
            onKeyPress={e => handleKeyPress(e, idx)}
            keyboardType="number-pad"
            maxLength={idx === 0 ? length : 1}
            style={[
              styles.cell,
              {
                flex: cellWidth ? undefined : 1,
                borderColor: char ? theme.colors.primary : theme.colors.outline,
                color: theme.colors.onSurface,
                backgroundColor: theme.colors.surface,
                width: responsiveCellWidth,
                height: cellWidth ? Math.min(56, Math.max(40, cellWidth * 1.4)) : 56,
                fontSize: cellWidth ? Math.min(22, Math.max(16, cellWidth * 0.55)) : 22,
                lineHeight: cellWidth ? Math.min(22, Math.max(16, cellWidth * 0.55)) : 22,
              },
            ]}
            textAlign="center"
            textAlignVertical="center"
            selectTextOnFocus
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'center',
  },
  cell: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 1.5,
    borderRadius: 12,
    fontWeight: '800',
    textAlignVertical: 'center',
  },
});