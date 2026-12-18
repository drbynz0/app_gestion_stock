import React, {useEffect} from 'react';
import {Platform, StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {PaperProvider} from 'react-native-paper';
import Toast, {BaseToast, ErrorToast, ToastConfig} from 'react-native-toast-message';
import {RootNavigator} from '@navigation/RootNavigator';
import {ErrorBoundary} from '@components/ErrorBoundary';
import {SvgIcon} from '@components/SvgIcon';
import {useBrandingStore} from '@store/brandingStore';
import {useAppearanceStore} from '@store/appearanceStore';
import {buildAppTheme} from '@theme/theme';
import {appConfig} from '@config/appConfig';

const toastConfig: ToastConfig = {
  success: props => <BaseToast {...props} style={{backgroundColor: '#16845B', borderLeftColor: '#0E6242'}} contentContainerStyle={{paddingHorizontal: 14}} text1Style={{color: '#FFFFFF', fontWeight: '700'}} text2Style={{color: '#FFFFFF'}} />,
  error: props => <ErrorToast {...props} style={{backgroundColor: '#C84040', borderLeftColor: '#A92C2C'}} contentContainerStyle={{paddingHorizontal: 14}} text1Style={{color: '#FFFFFF', fontWeight: '700'}} text2Style={{color: '#FFFFFF'}} />,
  info: props => <BaseToast {...props} style={{backgroundColor: '#27364A', borderLeftColor: '#1C2939'}} contentContainerStyle={{paddingHorizontal: 14}} text1Style={{color: '#FFFFFF', fontWeight: '700'}} text2Style={{color: '#FFFFFF'}} />,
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
            <Toast config={toastConfig} position="bottom" bottomOffset={104} />
          </PaperProvider>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
