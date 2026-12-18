import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {InternalOrdersStackParamList} from '@app-types/navigation';
import {InternalOrderListScreen} from '@screens/InternalOrders/InternalOrderListScreen';
import {InternalOrderDetailScreen} from '@screens/InternalOrders/InternalOrderDetailScreen';
import {InternalOrderFormScreen} from '@screens/InternalOrders/InternalOrderFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<InternalOrdersStackParamList>();

export function InternalOrdersNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="InternalOrderList" component={InternalOrderListScreen} />
      <Stack.Screen name="InternalOrderDetail" component={InternalOrderDetailScreen} />
      <Stack.Screen name="InternalOrderForm" component={InternalOrderFormScreen} />
    </Stack.Navigator>
  );
}

