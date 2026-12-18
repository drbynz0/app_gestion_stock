import React, {useState, useRef, useEffect, useCallback} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Pressable,
  Animated,
  Easing,
  Platform,
  BackHandler,
  Image,
  ImageSourcePropType,
} from 'react-native';
import {Text, useTheme} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AuthStackParamList} from '@app-types/navigation';
import {radii, shadows, spacing, useDynamicColors} from '@theme/theme';
import {haptics} from '@utils/haptics';
import {useReducedMotion} from '@hooks/useReducedMotion';

const ONBOARDING_COMPLETED_KEY = '@app_onboarding_completed_v1';
const ONBOARDING_CONTENT_VERSION = 1;

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed.completed === true && parsed.version >= ONBOARDING_CONTENT_VERSION;
  } catch {
    return false;
  }
}

export async function setOnboardingCompleted(): Promise<void> {
  try {
    await AsyncStorage.setItem(
      ONBOARDING_COMPLETED_KEY,
      JSON.stringify({completed: true, version: ONBOARDING_CONTENT_VERSION}),
    );
  } catch {
    // Ignore
  }
}

interface TourStep {
  id: string;
  title: string;
  description: string;
  illustration?: ImageSourcePropType;
  /** Clé de palette dérivée : 'primary' | 'secondary' | 'tertiary' */
  accent: 'primary' | 'secondary' | 'tertiary';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'stock',
    title: 'Maîtrisez votre stock',
    description:
      'Tous vos entrepôts et mouvements réunis dans un seul espace, à portée de main.',
    illustration: require('../../assets/onboarding/stock.png'),
    accent: 'primary',
  },
  {
    id: 'sales',
    title: 'Vendez en un geste',
    description:
      'Encaissez, facturez et suivez vos règlements sans quitter votre téléphone.',
    illustration: require('../../assets/onboarding/sales.png'),
    accent: 'secondary',
  },
  {
    id: 'scanner',
    title: 'Inventaire sur le terrain',
    description:
      'Scannez vos produits et ajustez vos quantités directement depuis votre mobile.',
    illustration: require('../../assets/onboarding/scanner.png'),
    accent: 'tertiary',
  },
  {
    id: 'security',
    title: 'Sécurisez votre équipe',
    description:
      'Donnez à chaque vendeur un accès adapté et gardez la maîtrise de votre activité.',
    illustration: require('../../assets/onboarding/security.png'),
    accent: 'primary',
  },
];

type Nav = NativeStackNavigationProp<AuthStackParamList>;

/* ---------- Résolution de la couleur d'accent depuis le thème ---------- */
function useAccentColor(accent: TourStep['accent']) {
  const theme = useTheme();
  const dynamic = useDynamicColors();
  const map = {
    primary: {
      solid: theme.colors.primary,
      soft: dynamic.primaryBg,
      border: dynamic.primaryBorder,
    },
    secondary: {
      solid: theme.colors.secondary,
      soft: dynamic.secondaryBg,
      border: dynamic.secondaryBorder,
    },
    tertiary: {
      solid: (theme.colors as any).tertiary ?? theme.colors.secondary,
      soft: (dynamic as any).purpleBg ?? dynamic.secondaryBg,
      border: (dynamic as any).purpleBorder ?? dynamic.secondaryBorder,
    },
  };
  return map[accent];
}

/* ---------- Cercles décoratifs dérivés du thème ---------- */
function DecorativeCircles({
  accentColor,
  secondaryColor,
}: {
  accentColor: string;
  secondaryColor: string;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.decorCircle,
          styles.decorTopLeft,
          {backgroundColor: accentColor, opacity: 0.18},
        ]}
      />
      <View
        style={[
          styles.decorCircleSm,
          styles.decorTopLeft2,
          {backgroundColor: secondaryColor, opacity: 0.28},
        ]}
      />
      <View
        style={[
          styles.decorCircle,
          styles.decorBottomRight,
          {backgroundColor: secondaryColor, opacity: 0.22},
        ]}
      />
      <View
        style={[
          styles.decorCircleSm,
          styles.decorBottomRight2,
          {backgroundColor: accentColor, opacity: 0.3},
        ]}
      />
      <View
        style={[
          styles.decorDot,
          styles.decorDotA,
          {backgroundColor: accentColor, opacity: 0.5},
        ]}
      />
      <View
        style={[
          styles.decorDot,
          styles.decorDotB,
          {backgroundColor: secondaryColor, opacity: 0.5},
        ]}
      />
    </View>
  );
}

/* ---------- Fallback illustration : composition géométrique en View ---------- */
function IllustrationFallback({
  accentSolid,
  accentSoft,
  accentBorder,
  letter,
}: {
  accentSolid: string;
  accentSoft: string;
  accentBorder: string;
  letter: string;
}) {
  return (
    <View style={styles.fallbackRoot}>
      {/* grand disque doux */}
      <View style={[styles.fallbackDisc, {backgroundColor: accentSoft}]} />
      {/* anneau */}
      <View
        style={[
          styles.fallbackRing,
          {borderColor: accentBorder, backgroundColor: 'transparent'},
        ]}
      />
      {/* carré arrondi central */}
      <View style={[styles.fallbackTile, {backgroundColor: accentSolid}]}>
        <Text style={styles.fallbackLetter}>{letter}</Text>
      </View>
      {/* petits blocs décoratifs */}
      <View
        style={[
          styles.fallbackBlobA,
          {backgroundColor: accentSolid, opacity: 0.55},
        ]}
      />
      <View
        style={[
          styles.fallbackBlobB,
          {backgroundColor: accentBorder, opacity: 0.9},
        ]}
      />
    </View>
  );
}

/* ---------- Slide animée ---------- */
function TourSlide({
  step,
  index,
  width,
  height,
  activeIndex,
  reduceMotion,
}: {
  step: TourStep;
  index: number;
  width: number;
  height: number;
  activeIndex: number;
  reduceMotion: boolean;
}) {
  const theme = useTheme();
  const accent = useAccentColor(step.accent);
  const isActive = index === activeIndex;

  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const compact = height < 700;
  const illustrationScale = height < 620 ? 0.68 : compact ? 0.78 : height < 780 ? 0.88 : 1;

  useEffect(() => {
    if (!isActive) return;
    if (reduceMotion) {
      scale.setValue(1);
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    scale.setValue(0.92);
    opacity.setValue(0);
    translateY.setValue(12);
    const animation = Animated.parallel([
      Animated.spring(scale, {
          toValue: 1,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [isActive, reduceMotion, scale, opacity, translateY]);

  return (
    <View style={[styles.slide, compact && styles.compactSlide, {width}]}>
      {/* Zone illustration */}
      <View style={[styles.illustrationZone, compact && styles.compactIllustrationZone]}>
        <DecorativeCircles
          accentColor={accent.solid}
          secondaryColor={theme.colors.secondary}
        />

        <Animated.View
          style={[
            styles.illustrationWrapper,
            {
              transform: [{scale: Animated.multiply(scale, illustrationScale)}],
            },
          ]}
        >
          {/* Halo de fond */}
          <View
            style={[styles.halo, {backgroundColor: accent.soft}]}
            pointerEvents="none"
          />

          {step.illustration ? (
            <Image
              source={step.illustration}
              style={styles.illustrationImage}
              resizeMode="contain"
              accessibilityLabel={`Illustration : ${step.title}`}
            />
          ) : (
            <IllustrationFallback
              accentSolid={accent.solid}
              accentSoft={accent.soft}
              accentBorder={accent.border}
              letter={step.title.charAt(0)}
            />
          )}
        </Animated.View>
      </View>

      {/* Bloc texte */}
      <Animated.View
        style={[
          styles.textBlock,
          compact && styles.compactTextBlock,
          {opacity, transform: [{translateY}]},
        ]}>
        <Text style={[styles.title, {color: theme.colors.onSurface}]}>
          {step.title}
        </Text>
        <Text
          style={[styles.description, {color: theme.colors.onSurfaceVariant}]}
        >
          {step.description}
        </Text>
      </Animated.View>
    </View>
  );
}

/* ---------- Pagination en tirets ---------- */
function PaginationDots({
  count,
  activeIndex,
  onPress,
  reduceMotion,
}: {
  count: number;
  activeIndex: number;
  onPress: (i: number) => void;
  reduceMotion: boolean;
}) {
  const theme = useTheme();
  const progressValues = useRef(
    Array.from({length: count}, (_, index) => new Animated.Value(index === activeIndex ? 1 : 0)),
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      progressValues.forEach((progress, index) => {
        progress.setValue(index === activeIndex ? 1 : 0);
      });
      return;
    }

    const animations = progressValues.map((progress, index) =>
      Animated.spring(progress, {
        toValue: index === activeIndex ? 1 : 0,
        friction: 9,
        tension: 90,
        useNativeDriver: false,
      }),
    );
    animations.forEach(animation => animation.start());
    return () => animations.forEach(animation => animation.stop());
  }, [activeIndex, progressValues, reduceMotion]);

  return (
    <View style={styles.dotsRow}>
      {Array.from({length: count}).map((_, i) => {
        const active = i === activeIndex;
        return (
          <Pressable
            key={i}
            onPress={() => onPress(i)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Aller à la slide ${i + 1} sur ${count}`}
            accessibilityState={{selected: active}}
          >
            <Animated.View
              style={[
                styles.dot,
                {
                  width: progressValues[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [6, 22],
                  }),
                  backgroundColor: active
                    ? theme.colors.primary
                    : theme.colors.surfaceVariant,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Écran principal ---------- */
export function MobileOnboardingTourScreen() {
  const navigation = useNavigation<Nav>();
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const previousWidth = useRef(width);
  const isLast = currentSlide === TOUR_STEPS.length - 1;

  const goToSlide = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= TOUR_STEPS.length) return;
      haptics.impactLight();
      setCurrentSlide(idx);
      scrollRef.current?.scrollTo({x: idx * width, animated: !reduceMotion});
    },
    [width, reduceMotion],
  );

  const handleFinish = async () => {
    haptics.notificationSuccess();
    await setOnboardingCompleted();
    navigation.replace('Login');
  };

  const handleNext = () => {
    if (currentSlide < TOUR_STEPS.length - 1) {
      goToSlide(currentSlide + 1);
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    haptics.impactLight();
    handleFinish();
  };

  useEffect(() => {
    if (previousWidth.current === width) return;
    previousWidth.current = width;
    scrollRef.current?.scrollTo({x: currentSlide * width, animated: false});
  }, [width, currentSlide]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (currentSlide > 0) {
        goToSlide(currentSlide - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [currentSlide, goToSlide]);

  return (
    <View
      style={[styles.container, {backgroundColor: theme.colors.background}]}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={e => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          if (idx >= 0 && idx < TOUR_STEPS.length && idx !== currentSlide) {
            setCurrentSlide(idx);
          }
        }}
        scrollEventThrottle={16}
        style={{flex: 1}}
      >
        {TOUR_STEPS.map((step, idx) => (
          <TourSlide
            key={step.id}
            step={step}
            index={idx}
            width={width}
            height={height - insets.top - insets.bottom}
            activeIndex={currentSlide}
            reduceMotion={reduceMotion}
          />
        ))}
      </ScrollView>

      {/* Footer : pagination + Skip + bouton d'action */}
      <View
        style={[
          styles.footer,
          {paddingBottom: Math.max(insets.bottom, spacing.md)},
        ]}
      >
        <PaginationDots
          count={TOUR_STEPS.length}
          activeIndex={currentSlide}
          onPress={goToSlide}
          reduceMotion={reduceMotion}
        />

        <View style={styles.actionsRow}>
          {!isLast ? (
            <Pressable
              onPress={handleSkip}
              hitSlop={10}
              style={({pressed}) => [pressed && {opacity: 0.6}]}
              accessibilityRole="button"
              accessibilityLabel="Passer le tour d’accueil"
            >
              <Text
                style={[
                  styles.skipText,
                  {color: theme.colors.onSurfaceVariant},
                ]}
              >
                Passer
              </Text>
            </Pressable>
          ) : (
            <View />
          )}

          {isLast ? (
            <Pressable
              onPress={handleFinish}
              style={({pressed}) => [
                styles.pillBtn,
                {backgroundColor: theme.colors.primary},
                pressed && {opacity: 0.9, transform: [{scale: 0.98}]},
              ]}
              accessibilityRole="button"
              accessibilityLabel="Commencer"
            >
              <Text
                style={[styles.pillBtnText, {color: theme.colors.onPrimary}]}
              >
                Commencer
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleNext}
              style={({pressed}) => [
                styles.roundBtn,
                {backgroundColor: theme.colors.primary},
                pressed && {opacity: 0.9, transform: [{scale: 0.96}]},
              ]}
              accessibilityRole="button"
              accessibilityLabel="Slide suivante"
            >
              {/* Chevron dessiné en pur View (aucune icône) */}
              <View style={styles.chevron}>
                <View
                  style={[
                    styles.chevronLine,
                    styles.chevronTop,
                    {backgroundColor: theme.colors.onPrimary},
                  ]}
                />
                <View
                  style={[
                    styles.chevronLine,
                    styles.chevronBottom,
                    {backgroundColor: theme.colors.onPrimary},
                  ]}
                />
              </View>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const HALO_SIZE = 280;
const ILLUSTRATION_SIZE = 240;

const styles = StyleSheet.create({
  container: {flex: 1},

  /* Slide */
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  compactSlide: {
    paddingTop: spacing.md,
  },

  /* Zone illustration */
  illustrationZone: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    height: HALO_SIZE + 40,
    marginTop: spacing.xl,
  },
  compactIllustrationZone: {
    height: 220,
    marginTop: spacing.xs,
  },
  illustrationWrapper: {
    width: HALO_SIZE,
    height: HALO_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: HALO_SIZE,
    height: HALO_SIZE,
    borderRadius: HALO_SIZE / 2,
  },
  illustrationImage: {
    width: ILLUSTRATION_SIZE,
    height: ILLUSTRATION_SIZE,
  },

  /* Fallback géométrique */
  fallbackRoot: {
    width: ILLUSTRATION_SIZE,
    height: ILLUSTRATION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackDisc: {
    position: 'absolute',
    width: ILLUSTRATION_SIZE * 0.9,
    height: ILLUSTRATION_SIZE * 0.9,
    borderRadius: (ILLUSTRATION_SIZE * 0.9) / 2,
    opacity: 0.75,
  },
  fallbackRing: {
    position: 'absolute',
    width: ILLUSTRATION_SIZE * 0.62,
    height: ILLUSTRATION_SIZE * 0.62,
    borderRadius: (ILLUSTRATION_SIZE * 0.62) / 2,
    borderWidth: 2,
  },
  fallbackTile: {
    width: ILLUSTRATION_SIZE * 0.42,
    height: ILLUSTRATION_SIZE * 0.42,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackLetter: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  fallbackBlobA: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    top: 18,
    right: 18,
  },
  fallbackBlobB: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    bottom: 22,
    left: 20,
  },

  /* Cercles décoratifs flottants */
  decorCircle: {position: 'absolute', width: 56, height: 56, borderRadius: 28},
  decorCircleSm: {position: 'absolute', width: 18, height: 18, borderRadius: 9},
  decorDot: {position: 'absolute', width: 10, height: 10, borderRadius: 5},
  decorTopLeft: {top: -10, left: -20},
  decorTopLeft2: {top: 80, left: 10},
  decorBottomRight: {bottom: 40, right: -18},
  decorBottomRight2: {bottom: 100, right: 20},
  decorDotA: {top: 120, right: 30},
  decorDotB: {bottom: 140, left: 30},

  /* Texte */
  textBlock: {
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.sm,
    maxWidth: 360,
  },
  compactTextBlock: {
    marginTop: spacing.xs,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  /* Footer */
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.lg,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
  },

  /* Bouton rond flèche */
  roundBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glowGreen,
  },
  chevron: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronLine: {
    position: 'absolute',
    width: 12,
    height: 2.5,
    borderRadius: 2,
  },
  chevronTop: {transform: [{rotate: '45deg'}, {translateY: -3}]},
  chevronBottom: {transform: [{rotate: '-45deg'}, {translateY: 3}]},

  /* Bouton pilule dernière slide */
  pillBtn: {
    height: 56,
    paddingHorizontal: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glowGreen,
  },
  pillBtnText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});