import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Modal, Pressable} from 'react-native';
import {Text, Icon, Button, useTheme} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {radii, shadows, spacing} from '@theme/theme';
import {haptics} from '@utils/haptics';

const WALKTHROUGH_KEY = '@app_walkthrough_seen_v1';

export async function hasSeenWalkthrough(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(WALKTHROUGH_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function markWalkthroughSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(WALKTHROUGH_KEY, 'true');
  } catch {
    // Ignore
  }
}

interface Step {
  icon: string;
  badge: string;
  title: string;
  content: string;
  targetTip: string;
}

const STEPS: Step[] = [
  {
    icon: 'menu',
    badge: 'ÉTAPE 1 / 4',
    title: 'Menu Principal & Navigation',
    content:
      'Appuyez sur le menu en haut à gauche pour accéder à tous les espaces : Stock, Ventes, Clients, Fournisseurs et Factures.',
    targetTip: '💡 Le tiroir latéral reste accessible depuis n’importe quel écran principal.',
  },
  {
    icon: 'magnify',
    badge: 'ÉTAPE 2 / 4',
    title: 'Recherche & Filtres Instantanés',
    content:
      'Utilisez la barre de recherche universelle pour retrouver vos articles par référence, code-barres ou désignation.',
    targetTip: '💡 Les puces de catégories vous permettent de filtrer en un seul toucher.',
  },
  {
    icon: 'plus-circle-outline',
    badge: 'ÉTAPE 3 / 4',
    title: 'Bouton Flottant (FAB)',
    content:
      'Le bouton circulaire vert (+) en bas à droite est disponible sur toutes vos listes pour créer rapidement un produit, une vente ou un mouvement.',
    targetTip: '💡 Touchez-le pour démarrer une opération sans passer par plusieurs menus.',
  },
  {
    icon: 'barcode-scan',
    badge: 'ÉTAPE 4 / 4',
    title: 'Scan Code-Barres & Inventaire',
    content:
      'En magasin ou dans les rayons, utilisez l’icône de scanner pour identifier instantanément un produit ou effectuer un comptage rapide.',
    targetTip: '💡 Compatible avec la caméra de votre téléphone et les douchettes Bluetooth.',
  },
];

interface AppWalkthroughModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AppWalkthroughModal({visible, onClose}: AppWalkthroughModalProps) {
  const theme = useTheme();
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (visible) {
      setCurrentStep(0);
    }
  }, [visible]);

  const handleNext = async () => {
    haptics.impactLight();
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      haptics.notificationSuccess();
      await markWalkthroughSeen();
      onClose();
    }
  };

  const handleSkip = async () => {
    haptics.impactLight();
    await markWalkthroughSeen();
    onClose();
  };

  if (!visible) return null;

  const step = STEPS[currentStep];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Top Row with Badge & Skip */}
          <View style={styles.cardHeader}>
            <View style={styles.badgeWrap}>
              <Text style={styles.badgeText}>{step.badge}</Text>
            </View>
            <Pressable onPress={handleSkip} hitSlop={8}>
              <Text style={styles.skipBtnText}>Ignorer</Text>
            </Pressable>
          </View>

          {/* Icon Circle */}
          <View style={styles.iconCircleOuter}>
            <View style={styles.iconCircle}>
              <Icon source={step.icon} size={36} color="#6fc6e0" />
            </View>
          </View>

          {/* Title & Content */}
          <Text style={styles.stepTitle}>{step.title}</Text>
          <Text style={styles.stepContent}>{step.content}</Text>

          {/* Interactive Tip Box */}
          <View style={styles.tipBox}>
            <Text style={styles.tipText}>{step.targetTip}</Text>
          </View>

          {/* Dots Indicator */}
          <View style={styles.dotsRow}>
            {STEPS.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  idx === currentStep && styles.dotActive,
                ]}
              />
            ))}
          </View>

          {/* Footer Actions */}
          <Button
            mode="contained"
            onPress={handleNext}
            style={styles.actionBtn}
            contentStyle={{height: 46}}
            labelStyle={styles.actionBtnLabel}>
            {currentStep === STEPS.length - 1 ? 'J’ai compris !' : 'Étape suivante'}
          </Button>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 14, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0E131F',
    borderRadius: radii.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    ...shadows.glowGreen,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: spacing.md,
  },
  badgeWrap: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: '#6fc6e01f',
    borderWidth: 1,
    borderColor: '#6fc6e040',
  },
  badgeText: {
    color: '#6fc6e0',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  skipBtnText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '600',
  },
  iconCircleOuter: {
    marginVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#6fc6e01f',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 229, 153, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  stepContent: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  tipBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginTop: spacing.md,
  },
  tipText: {
    color: '#E2E8F0',
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginVertical: spacing.lg,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  dotActive: {
    width: 20,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6fc6e0',
  },
  actionBtn: {
    width: '100%',
    borderRadius: radii.md,
    backgroundColor: '#6fc6e0',
  },
  actionBtnLabel: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 14,
  },
});
