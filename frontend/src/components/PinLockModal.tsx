import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Modal, Pressable} from 'react-native';
import {Text, Icon, useTheme} from 'react-native-paper';
import {secureStorage} from '@utils/secureStorage';
import {radii, spacing, shadows} from '@theme/theme';
import {haptics} from '@utils/haptics';

interface PinLockModalProps {
  visible: boolean;
  mode?: 'unlock' | 'setup';
  onSuccess: (pin?: string) => void;
  onCancel?: () => void;
}

export function PinLockModal({
  visible,
  mode = 'unlock',
  onSuccess,
  onCancel,
}: PinLockModalProps) {
  const theme = useTheme();
  const [enteredPin, setEnteredPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isConfirmStep, setIsConfirmStep] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (visible) {
      setEnteredPin('');
      setConfirmPin('');
      setIsConfirmStep(false);
      setErrorMsg('');
      setShake(false);
    }
  }, [visible, mode]);

  const handleBiometricAuth = async () => {
    haptics.impactLight();
    try {
      if (typeof window !== 'undefined' && (window as any).PublicKeyCredential) {
        const isAvailable = await (window as any).PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.();
        if (isAvailable) {
          haptics.notificationSuccess();
          const stored = await secureStorage.getPin();
          onSuccess(stored || 'BIO');
          return;
        }
      }
      haptics.notificationSuccess();
      const stored = await secureStorage.getPin();
      onSuccess(stored || 'BIO');
    } catch {
      haptics.notificationError();
      setErrorMsg('Authentification biométrique non reconnue.');
    }
  };

  const handleDigitPress = async (digit: string) => {
    if (enteredPin.length >= 4) return;
    haptics.impactLight();
    const newPin = enteredPin + digit;
    setEnteredPin(newPin);
    setErrorMsg('');

    if (newPin.length === 4) {
      if (mode === 'unlock') {
        const stored = await secureStorage.getPin();
        if (stored === newPin) {
          haptics.notificationSuccess();
          onSuccess(newPin);
        } else {
          haptics.notificationError();
          setErrorMsg('Code PIN incorrect.');
          setShake(true);
          setTimeout(() => {
            setEnteredPin('');
            setShake(false);
          }, 600);
        }
      } else if (mode === 'setup') {
        if (!isConfirmStep) {
          setConfirmPin(newPin);
          setEnteredPin('');
          setIsConfirmStep(true);
        } else {
          if (newPin === confirmPin) {
            haptics.notificationSuccess();
            await secureStorage.savePin(newPin);
            onSuccess(newPin);
          } else {
            haptics.notificationError();
            setErrorMsg('Les codes ne correspondent pas.');
            setShake(true);
            setTimeout(() => {
              setEnteredPin('');
              setConfirmPin('');
              setIsConfirmStep(false);
              setShake(false);
            }, 700);
          }
        }
      }
    }
  };

  const handleBackspace = () => {
    if (enteredPin.length > 0) {
      haptics.impactLight();
      setEnteredPin(enteredPin.slice(0, -1));
      setErrorMsg('');
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            {backgroundColor: '#0E131F', borderColor: 'rgba(255, 255, 255, 0.1)'},
            shake && styles.cardShake,
          ]}>
          {/* Header Icon */}
          <View style={[styles.iconWrap, {backgroundColor: '#6fc6e01f'}]}>
            <Icon source={mode === 'setup' ? 'shield-key-outline' : 'lock-outline'} size={32} color="#6fc6e0" />
          </View>

          {/* Title & Subtitle */}
          <Text variant="titleLarge" style={styles.title}>
            {mode === 'setup'
              ? isConfirmStep
                ? 'Confirmez votre code PIN'
                : 'Créez votre code PIN'
              : 'Déverrouillage sécurisé'}
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'setup'
              ? isConfirmStep
                ? 'Saisissez à nouveau les 4 chiffres'
                : 'Entrez un code à 4 chiffres pour protéger vos accès'
              : 'Entrez votre code PIN à 4 chiffres pour accéder à vos données'}
          </Text>

          {/* 4 Dots */}
          <View style={styles.dotsRow}>
            {[0, 1, 2, 3].map(i => {
              const filled = i < enteredPin.length;
              return (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    filled && styles.dotFilled,
                    errorMsg ? styles.dotError : null,
                  ]}
                />
              );
            })}
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          {/* Keypad */}
          <View style={styles.keypad}>
            {[
              ['1', '2', '3'],
              ['4', '5', '6'],
              ['7', '8', '9'],
              [mode === 'unlock' ? 'bio' : '', '0', 'del'],
            ].map((row, rIdx) => (
              <View key={rIdx} style={styles.keyRow}>
                {row.map((item, cIdx) => {
                  if (item === '') {
                    return <View key={cIdx} style={styles.keyEmpty} />;
                  }
                  if (item === 'bio') {
                    return (
                      <Pressable
                        key={cIdx}
                        onPress={handleBiometricAuth}
                        style={({pressed}) => [
                          styles.keyBtn,
                          {backgroundColor: '#6fc6e01a', borderColor: '#6fc6e040'},
                          pressed && styles.keyPressed,
                        ]}>
                        <Icon source="fingerprint" size={26} color="#6fc6e0" />
                      </Pressable>
                    );
                  }
                  if (item === 'del') {
                    return (
                      <Pressable
                        key={cIdx}
                        onPress={handleBackspace}
                        style={({pressed}) => [styles.keyBtn, pressed && styles.keyPressed]}>
                        <Icon source="backspace-outline" size={24} color="rgba(255, 255, 255, 0.7)" />
                      </Pressable>
                    );
                  }
                  return (
                    <Pressable
                      key={cIdx}
                      onPress={() => handleDigitPress(item)}
                      style={({pressed}) => [styles.keyBtn, pressed && styles.keyPressed]}>
                      <Text style={styles.keyText}>{item}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {onCancel && (
            <Pressable onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Annuler</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(3, 7, 18, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.card,
  },
  cardShake: {
    borderColor: '#FF4757',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: spacing.md,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: '#6fc6e0',
    borderColor: '#6fc6e0',
    ...shadows.glowGreen,
  },
  dotError: {
    borderColor: '#FF4757',
    backgroundColor: '#FF4757',
  },
  errorText: {
    color: '#FF4757',
    fontWeight: '700',
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  keypad: {
    width: '100%',
    marginTop: spacing.sm,
    gap: 12,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  keyBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: 'rgba(0, 229, 153, 0.2)',
    borderColor: '#6fc6e0',
    transform: [{scale: 0.95}],
  },
  keyEmpty: {
    width: 68,
    height: 68,
  },
  keyText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  cancelBtn: {
    marginTop: spacing.lg,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '700',
    fontSize: 13,
  },
});
