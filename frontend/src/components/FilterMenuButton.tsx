import React, {useState} from 'react';
import {Pressable, StyleSheet} from 'react-native';
import {Icon, Menu, useTheme} from 'react-native-paper';
import {radii} from '@theme/theme';

export interface FilterMenuOption<Value extends string | number = string> {
  label: string;
  value: Value;
}

interface Props<Value extends string | number> {
  icon: string;
  accessibilityLabel: string;
  value: Value;
  options: FilterMenuOption<Value>[];
  onSelect: (value: Value) => void;
  extraItem?: {label: string; icon: string; onPress: () => void};
}

export function FilterMenuButton<Value extends string | number>({
  icon,
  accessibilityLabel,
  value,
  options,
  onSelect,
  extraItem,
}: Props<Value>) {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const isFiltered = options.length > 0 && value !== options[0].value;

  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      anchorPosition="bottom"
      contentStyle={{backgroundColor: theme.colors.surface, borderColor: theme.colors.outline, borderWidth: 1, marginTop: 4}}
      anchor={
        <Pressable
          onPress={() => setVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{expanded: visible}}
          style={({pressed}) => [
            styles.button,
            {
              backgroundColor: isFiltered ? theme.colors.primaryContainer : theme.colors.surface,
              borderColor: isFiltered ? theme.colors.primary : theme.colors.outline,
              opacity: pressed ? 0.75 : 1,
            },
          ]}>
          <Icon source={icon} size={21} color={isFiltered ? theme.colors.primary : theme.colors.onSurfaceVariant} />
        </Pressable>
      }>
      {options.map(option => (
        <Menu.Item
          key={option.value}
          title={option.label}
          leadingIcon={value === option.value ? 'check' : undefined}
          onPress={() => {
            onSelect(option.value);
            setVisible(false);
          }}
        />
      ))}
      {extraItem ? (
        <Menu.Item
          title={extraItem.label}
          leadingIcon={extraItem.icon}
          onPress={() => {setVisible(false); extraItem.onPress();}}
        />
      ) : null}
    </Menu>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
