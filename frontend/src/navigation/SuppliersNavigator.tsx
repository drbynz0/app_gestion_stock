import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SuppliersStackParamList} from '@app-types/navigation';
import {SupplierListScreen} from '@screens/Suppliers/SupplierListScreen';
import {SupplierFormScreen} from '@screens/Suppliers/SupplierFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<SuppliersStackParamList>();

export function SuppliersNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="SupplierList" component={SupplierListScreen} />
      <Stack.Screen name="SupplierForm" component={SupplierFormScreen} />
    </Stack.Navigator>
  );
}

