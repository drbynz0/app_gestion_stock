import React, {useState, useEffect} from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@app-types/navigation';
import {LoginScreen} from '@screens/Auth/LoginScreen';
import {AppOverviewScreen} from '@screens/Auth/AppOverviewScreen';
import {CompanyOnboardingScreen} from '@screens/Auth/CompanyOnboardingScreen';
import {ForgotPasswordScreen} from '@screens/Auth/ForgotPasswordScreen';
import {VerifyCodeScreen} from '@screens/Auth/VerifyCodeScreen';
import {ResetPasswordScreen} from '@screens/Auth/ResetPasswordScreen';
import {
  MobileOnboardingTourScreen,
  hasCompletedOnboarding,
} from '@screens/Auth/MobileOnboardingTourScreen';
import {SplashScreen} from '@screens/Auth/SplashScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const screenOptions = useStackScreenOptions();
  const [checkingTour, setCheckingTour] = useState(true);
  const [completedTour, setCompletedTour] = useState(false);

  useEffect(() => {
    hasCompletedOnboarding().then(completed => {
      setCompletedTour(completed);
      setCheckingTour(false);
    });
  }, []);

  if (checkingTour) {
    return <SplashScreen label="PrÃ©paration de lâ€™espace..." />;
  }

  return (
    <Stack.Navigator
      id={undefined}
      initialRouteName={completedTour ? 'Login' : 'MobileOnboardingTour'}
      screenOptions={screenOptions}>
      <Stack.Screen name="MobileOnboardingTour" component={MobileOnboardingTourScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="AppOverview" component={AppOverviewScreen} />
      <Stack.Screen name="CompanyOnboarding" component={CompanyOnboardingScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}


