import React, {useEffect, useRef} from 'react';
import {View, StyleSheet, Animated, Image} from 'react-native';
import {Text, Icon} from 'react-native-paper';
import {useBrandingStore} from '@store/brandingStore';
import {radii, shadows, spacing} from '@theme/theme';

interface SplashScreenProps {
  label?: string;
}

export function SplashScreen({label = 'Initialisation sécurisée...'}: SplashScreenProps) {
  const branding = useBrandingStore(s => s.branding);
  const pulseAnim = useRef(new Animated.Value(0.95)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Loop Pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim, fadeAnim]);

  return (
    <View style={styles.container}>
      {/* Background glow circle */}
      <View style={styles.glowAura} />

      <Animated.View style={[styles.content, {opacity: fadeAnim}]}>
        {/* Animated Brand Logo Container */}
        <Animated.View style={[styles.logoWrapper, {transform: [{scale: pulseAnim}]}]}>
          <View style={styles.logoCircleOuter}>
            <View style={styles.logoCircleInner}>
              {branding.logoUri ? (
                <Image
                  source={{uri: branding.logoUri}}
                  style={styles.logoImg}
                  resizeMode="contain"
                />
              ) : (
                <Icon source="package-variant-closed" size={48} color="#6fc6e0" />
              )}
            </View>
          </View>
        </Animated.View>

        {/* Brand Name & Tagline */}
        <Text style={styles.brandTitle}>
          {branding.appName}
        </Text>
        <Text style={styles.brandSubtitle}>
          SUITE MOBILE D'ENTREPÔT & POINT DE VENTE
        </Text>

        {/* Minimalist Loading Bar */}
        <View style={styles.loaderContainer}>
          <View style={styles.loaderBar} />
        </View>

        <Text style={styles.statusLabel}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070A0F',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowAura: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(0, 229, 153, 0.04)',
    filter: 'blur(50px)' as any,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  logoWrapper: {
    marginBottom: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircleOuter: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(0, 229, 153, 0.08)',
    borderWidth: 1.5,
    borderColor: '#6fc6e040',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glowGreen,
  },
  logoCircleInner: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#0E131F',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: {
    width: 64,
    height: 64,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.2,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  brandSubtitle: {
    color: '#6fc6e0',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginTop: 6,
    opacity: 0.85,
    textAlign: 'center',
  },
  loaderContainer: {
    width: 140,
    height: 3,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 36,
    overflow: 'hidden',
  },
  loaderBar: {
    width: '45%',
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: '#6fc6e0',
  },
  statusLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    marginTop: 12,
    letterSpacing: 0.3,
  },
});
