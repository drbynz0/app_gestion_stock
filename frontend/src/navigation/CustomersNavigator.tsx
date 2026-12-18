import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {CustomersStackParamList} from '@app-types/navigation';
import {CustomerListScreen} from '@screens/Customers/CustomerListScreen';
import {CustomerFormScreen} from '@screens/Customers/CustomerFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<CustomersStackParamList>();

export function CustomersNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="CustomerList" component={CustomerListScreen} />
      <Stack.Screen name="CustomerForm" component={CustomerFormScreen} />
    </Stack.Navigator>
  );
}

