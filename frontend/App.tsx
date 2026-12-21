import React, {useEffect, useState} from 'react';
import {Easing, Platform, Pressable, StatusBar, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {PaperProvider} from 'react-native-paper';
import Toast, {ToastConfig} from 'react-native-toast-message';
import {RootNavigator} from '@navigation/RootNavigator';
import {ErrorBoundary} from '@components/ErrorBoundary';
import {SvgIcon} from '@components/SvgIcon';
import {useBrandingStore} from '@store/brandingStore';
import {useAppearanceStore} from '@store/appearanceStore';
import {buildAppTheme} from '@theme/theme';
import {appConfig} from '@config/appConfig';
import {NotificationToast} from '@components/NotificationToast';

const toastConfig: ToastConfig = {
  success: props => <NotificationToast variant="success" title={props.text1} description={props.text2} isVisible={props.isVisible} />,
  error: props => <NotificationToast variant="error" title={props.text1} description={props.text2} isVisible={props.isVisible} />,
  info: props => <NotificationToast variant="info" title={props.text1} description={props.text2} isVisible={props.isVisible} />,
};

function PaperSvgIcon({
  name,
  color,
  size,
  direction,
  testID,
}: {
  name: string;
  color?: string;
  size: number;
  direction: 'rtl' | 'ltr';
  testID?: string;
}) {
  return (
    <SvgIcon
      name={name}
      color={color}
      size={size}
      direction={direction}
      testID={testID}
    />
  );
}

export default function App() {
  const [toastVisible, setToastVisible] = useState(false);
  const branding = useBrandingStore(s => s.branding);
  const darkMode = useAppearanceStore(s => s.darkMode);
  const theme = buildAppTheme(branding, darkMode);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = theme.colors.background;
      document.body.style.backgroundColor = theme.colors.background;
      document.title = branding.appName || appConfig.defaultAppName;
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.style.backgroundColor = theme.colors.background;
    }
  }, [branding.appName, theme.colors.background]);

  return (
    <GestureHandlerRootView style={{flex: 1, backgroundColor: theme.colors.background}}>
      <ErrorBoundary>
        <SafeAreaProvider style={{flex: 1, backgroundColor: theme.colors.background}}>
          <PaperProvider
            theme={theme}
            settings={{
              icon: PaperSvgIcon,
            }}>
            <StatusBar
              barStyle={darkMode ? 'light-content' : 'dark-content'}
              backgroundColor={theme.colors.background}
            />
            <RootNavigator />
            {toastVisible ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fermer la notification"
                onPress={() => Toast.hide()}
                style={styles.toastOutsideDismiss}
              />
            ) : null}
            <Toast
              config={toastConfig}
              position="bottom"
              bottomOffset={0}
              autoHide={false}
              swipeable={false}
              onShow={() => setToastVisible(true)}
              onHide={() => setToastVisible(false)}
              animationConfig={{
                enter: {type: 'timing', duration: 300, easing: Easing.out(Easing.cubic)},
                exit: {type: 'timing', duration: 260, easing: Easing.in(Easing.cubic)},
              }}
            />
          </PaperProvider>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  toastOutsideDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
});
