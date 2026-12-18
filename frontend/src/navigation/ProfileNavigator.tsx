import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {ProfileStackParamList} from '@app-types/navigation';
import {ProfileScreen} from '@screens/Profile/ProfileScreen';
import {EditProfileScreen} from '@screens/Profile/EditProfileScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="ProfileMain" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    </Stack.Navigator>
  );
}

