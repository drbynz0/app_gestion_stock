import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  Platform,
  Animated,
  Vibration,
  TextInput as RNTextInput,
  PermissionsAndroid,
  requireNativeComponent,
} from 'react-native';
import {Text, Surface, Icon, useTheme, Button} from 'react-native-paper';
import {radii, spacing, shadows} from '@theme/theme';
import {haptics} from '@utils/haptics';

const NativeBarcodeScanner = Platform.OS === 'android'
  ? requireNativeComponent<any>('BarcodeScannerView')
  : null;

// ─── Beep Audio Feedback ───────────────────────────────────────────────────────
// Plays a quick 880 Hz beep via Web Audio API on web, or device vibration on mobile.
const playBeep = () => {
  haptics.scanSuccess();
  if (Platform.OS === 'web') {
    try {
      const AudioContext =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.18);

      oscillator.onended = () => ctx.close();
    } catch {}
  } else {
    // Haptic vibration pattern: short beep-like pulse
    Vibration.vibrate(80);
  }
};

/** Fallback web pour les navigateurs sans l'API native BarcodeDetector. */
async function loadWebBarcodeReader(): Promise<any> {
  const webWindow = window as any;
  if (webWindow.ZXingBrowser?.BrowserMultiFormatReader) return webWindow.ZXingBrowser;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-zxing-browser]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), {once: true});
      existing.addEventListener('error', () => reject(new Error('ZXing indisponible')), {once: true});
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/@zxing/browser@0.2.1/umd/zxing-browser.min.js';
    script.async = true;
    script.dataset.zxingBrowser = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('ZXing indisponible'));
    document.head.appendChild(script);
  });

  if (!webWindow.ZXingBrowser?.BrowserMultiFormatReader) throw new Error('ZXing indisponible');
  return webWindow.ZXingBrowser;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
  title?: string;
  subtitle?: string;
}

export function BarcodeScannerModal({
  visible,
  onClose,
  onScan,
  title = 'Scanner Code-Barres / QR',
  subtitle = 'Placez le code dans le viseur ou saisissez-le manuellement',
}: Props) {
  const theme = useTheme();
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(false);

  // Animation de la ligne laser
  const laserAnim = useRef(new Animated.Value(0)).current;
  const videoRef = useRef<any>(null);
  const streamRef = useRef<any>(null);

  const handleSuccess = useCallback((code: string) => {
    const clean = code.trim();
    if (!clean) return;
    // 🔊 Play beep feedback before closing
    playBeep();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t: any) => t.stop());
      streamRef.current = null;
    }
    onScan(clean);
    onClose();
  }, [onScan, onClose]);

  useEffect(() => {
    if (visible) {
      setManualCode('');
      setCameraError(null);

      // Animation laser boucle continue
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 1800,
            useNativeDriver: true,
          }),
        ]),
      ).start();

      // Gestion caméra Web. `environment` est une préférence : sur PC, la webcam
      // intégrée est généralement une caméra frontale.
      if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError('Caméra indisponible dans ce contexte. Ouvrez l’application sur localhost ou en HTTPS et autorisez la webcam.');
          setHasCamera(false);
          return;
        }
        let active = true;
        navigator.mediaDevices
          .getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}})
          .then(stream => {
            if (!active) {
              stream.getTracks().forEach(t => t.stop());
              return;
            }
            streamRef.current = stream;
            setHasCamera(true);

            // Attacher au DOM video element
            setTimeout(() => {
              const video = document.getElementById('barcode-scanner-video') as HTMLVideoElement | null;
              if (video) {
                video.srcObject = stream;
                video.setAttribute('playsinline', 'true');
                video.play().catch(() => {});

                // Détection native si les formats sont pris en charge, sinon ZXing.
                const startZXing = () => {
                  if (!active || (video as any)._zxingStarted) return;
                  (video as any)._zxingStarted = true;
                  loadWebBarcodeReader()
                    .then(ZXingBrowser => {
                      if (!active) return;
                      const reader = new ZXingBrowser.BrowserMultiFormatReader();
                      return reader.decodeFromVideoElement(video, (result: any) => {
                        if (!active || !result?.getText) return;
                        const value = result.getText();
                        if (value) handleSuccess(value);
                      }).then((controls: any) => {
                        (video as any)._zxingControls = controls;
                      });
                    })
                    .catch(() => setCameraError('Lecture automatique indisponible. Vérifiez votre connexion ou saisissez le code manuellement.'));
                };

                if (!('BarcodeDetector' in window)) {
                  startZXing();
                } else {
                  const Detector = (window as any).BarcodeDetector;
                  const requestedFormats = ['ean_13', 'ean_8', 'code_128', 'qr_code', 'upc_a', 'upc_e', 'code_39'];
                  Promise.resolve(
                    typeof Detector.getSupportedFormats === 'function'
                      ? Detector.getSupportedFormats()
                      : requestedFormats,
                  ).then((supportedFormats: string[]) => {
                    if (!active) return;
                    const formats = requestedFormats.filter(format => supportedFormats.includes(format));
                    if (formats.length === 0) {
                      startZXing();
                      return;
                    }

                    let barcodeDetector: any;
                    try {
                      barcodeDetector = new Detector({formats});
                    } catch {
                      startZXing();
                      return;
                    }

                    const interval = setInterval(async () => {
                      if (!active || video.readyState !== video.HAVE_ENOUGH_DATA) return;
                      try {
                        const barcodes = await barcodeDetector.detect(video);
                        const raw = barcodes?.[0]?.rawValue;
                        if (raw) {
                          clearInterval(interval);
                          handleSuccess(raw);
                        }
                      } catch {
                        clearInterval(interval);
                        startZXing();
                      }
                    }, 400);
                    (video as any)._barcodeInterval = interval;
                  }).catch(startZXing);
                }
              }
            }, 100);
          })
          .catch(() => {
            setCameraError('Accès caméra refusé ou non disponible. Utilisez la saisie manuelle.');
            setHasCamera(false);
          });

        return () => {
          active = false;
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t: any) => t.stop());
            streamRef.current = null;
          }
          if (Platform.OS === 'web') {
            const video = document.getElementById('barcode-scanner-video') as any;
            if (video && video._barcodeInterval) {
              clearInterval(video._barcodeInterval);
            }
            if (video && video._zxingControls) {
              video._zxingControls.stop();
            }
          }
        };
      }
      if (Platform.OS === 'android') {
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)
          .then(result => {
            const granted = result === PermissionsAndroid.RESULTS.GRANTED;
            setHasCamera(granted);
            if (!granted) setCameraError('L’accès à la caméra est requis pour scanner un code-barres. Autorisez-la dans les réglages du téléphone.');
          })
          .catch(() => setCameraError('Impossible de demander l’accès à la caméra.'));
      }
    } else {
      laserAnim.stopAnimation();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t: any) => t.stop());
        streamRef.current = null;
      }
    }
  }, [visible, handleSuccess, laserAnim]);

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 180],
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Surface
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: 'rgba(255, 255, 255, 0.12)',
            },
          ]}
          elevation={0}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleWrap}>
              <View style={[styles.iconBox, {backgroundColor: '#6fc6e01f'}]}>
                <Icon source="barcode-scan" size={22} color="#6fc6e0" />
              </View>
              <View>
                <Text variant="titleMedium" style={{color: theme.colors.onSurface, fontWeight: '800'}}>
                  {title}
                </Text>
                <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>
                  {subtitle}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Icon source="close" size={20} color={theme.colors.onSurfaceVariant} />
            </Pressable>
          </View>

          {/* Viseur Caméra & Scan */}
          <View style={styles.viewfinderContainer}>
            {Platform.OS === 'web' && hasCamera && (
              <video
                id="barcode-scanner-video"
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: radii.md,
                }}
                autoPlay
                muted
                playsInline
              />
            )}
            {Platform.OS === 'android' && hasCamera && NativeBarcodeScanner && (
              <NativeBarcodeScanner
                enabled={visible}
                onBarcodeRead={(event: any) => handleSuccess(event.nativeEvent.value)}
                style={StyleSheet.absoluteFill}
              />
            )}

            {/* Cadre de ciblage */}
            <View style={styles.targetFrame}>
              {/* Coins du viseur néon */}
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />

              {/* Ligne laser animée */}
              <Animated.View
                style={[
                  styles.laserLine,
                  {
                    transform: [{translateY: laserTranslateY}],
                  },
                ]}
              />
            </View>

            {cameraError && (
              <View style={styles.errorOverlay}>
                <Icon source="camera-off" size={24} color="#FFA502" />
                <Text style={styles.errorText}>{cameraError}</Text>
              </View>
            )}
          </View>

          {/* Saisie Rapide / Douchette Laser */}
          <View style={styles.manualInputSection}>
            <Text variant="labelSmall" style={[styles.inputLabel, {color: theme.colors.onSurfaceVariant}]}>
              SAISIE MANUELLE OU DOUCHETTE LASER
            </Text>
            <View
              style={[
                styles.inputWrapper,
                {
                  backgroundColor: theme.colors.surfaceVariant,
                  borderColor: 'rgba(255, 255, 255, 0.08)',
                },
              ]}>
              <Icon source="barcode" size={20} color="#6fc6e0" />
              <RNTextInput
                value={manualCode}
                onChangeText={setManualCode}
                placeholder="Ex: 8435123498765 ou SKU-001"
                placeholderTextColor={theme.colors.outline}
                style={[styles.textInput, {color: theme.colors.onSurface}]}
                autoCapitalize="characters"
                onSubmitEditing={() => handleSuccess(manualCode)}
                returnKeyType="done"
              />
              {manualCode.length > 0 && (
                <Pressable onPress={() => handleSuccess(manualCode)} style={styles.submitBtn}>
                  <Text style={styles.submitText}>Valider</Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Raccourcis de test rapides */}
          <View style={styles.quickTestsRow}>
            <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant, fontSize: 11}}>
              Exemples rapides :
            </Text>
            {['PRD-001', 'SKU-892', 'EAN-13'].map(ex => (
              <Pressable key={ex} onPress={() => handleSuccess(ex)} style={styles.sampleChip}>
                <Text style={styles.sampleText}>{ex}</Text>
              </Pressable>
            ))}
          </View>

          {/* Bouton Annuler */}
          <Button mode="text" onPress={onClose} textColor={theme.colors.onSurfaceVariant} style={{marginTop: spacing.xs}}>
            Fermer
          </Button>
        </Surface>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create<any>({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
  },
  viewfinderContainer: {
    width: '100%',
    height: 200,
    backgroundColor: '#04060A',
    borderRadius: radii.lg,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  targetFrame: {
    width: 220,
    height: 140,
    position: 'relative',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: '#6fc6e0',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 6,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 6,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 6,
  },
  laserLine: {
    width: '100%',
    height: 2,
    backgroundColor: '#6fc6e0',
    shadowColor: '#6fc6e0',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 14, 22, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  errorText: {
    color: '#CBD5E1',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  manualInputSection: {
    marginTop: spacing.md,
  },
  inputLabel: {
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    height: 46,
    gap: spacing.xs,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: '#6fc6e0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  submitText: {
    color: '#051A11',
    fontWeight: '800',
    fontSize: 12,
  },
  quickTestsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.sm,
    flexWrap: 'wrap',
  },
  sampleChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sampleText: {
    color: '#00D2FF',
    fontSize: 11,
    fontWeight: '700',
  },
});
