import React from 'react';
import {Image, StyleSheet, View} from 'react-native';

interface AppLogoProps {
  size?: number;
}

export function AppLogo({size = 40}: AppLogoProps) {
  return (
    <View
      style={[
        styles.container,
        {width: size, height: size, borderRadius: size * 0.24},
      ]}>
      <Image
        source={require('../assets/logo/logo.png')}
        style={{width: size * 0.9, height: size * 0.9}}
        resizeMode="contain"
        accessibilityLabel="Logo de l’application"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
