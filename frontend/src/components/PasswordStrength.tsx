// screens/onboarding/components/PasswordStrength.tsx
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from 'react-native-paper';

function scorePassword(pwd: string) {
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return Math.min(score, 4);
}

const LABELS = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'];
const COLORS = ['#FF4757', '#FF7F50', '#FFA500', '#00C896', '#00D2FF'];

export function PasswordStrength({value}: {value: string}) {
  const theme = useTheme();
  const score = scorePassword(value);
  const color = COLORS[score];

  return (
    <View style={styles.wrap}>
      <View style={styles.bars}>
        {[0, 1, 2, 3].map(i => (
          <View
            key={i}
            style={[
              styles.bar,
              {backgroundColor: i <= score && value ? color : 'rgba(128,128,128,0.15)'},
            ]}
          />
        ))}
      </View>
      {value ? (
        <Text style={[styles.label, {color: theme.colors.onSurfaceVariant}]}>
          Force : <Text style={{color, fontWeight: '700'}}>{LABELS[score]}</Text>
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {marginTop: 8, marginBottom: 4},
  bars: {flexDirection: 'row', gap: 6},
  bar: {flex: 1, height: 4, borderRadius: 2},
  label: {fontSize: 12, marginTop: 6},
});