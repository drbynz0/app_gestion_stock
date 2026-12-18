import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {ExternalOrdersStackParamList} from '@app-types/navigation';
import {ExternalOrderListScreen} from '@screens/ExternalOrders/ExternalOrderListScreen';
import {ExternalOrderDetailScreen} from '@screens/ExternalOrders/ExternalOrderDetailScreen';
import {ExternalOrderFormScreen} from '@screens/ExternalOrders/ExternalOrderFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<ExternalOrdersStackParamList>();

export function ExternalOrdersNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="ExternalOrderList" component={ExternalOrderListScreen} />
      <Stack.Screen name="ExternalOrderDetail" component={ExternalOrderDetailScreen} />
      <Stack.Screen name="ExternalOrderForm" component={ExternalOrderFormScreen} />
    </Stack.Navigator>
  );
}

