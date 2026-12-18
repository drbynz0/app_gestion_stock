import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {InvoicesStackParamList} from '@app-types/navigation';
import {InvoicesTabsScreen} from '@screens/Invoices/InvoicesTabsScreen';
import {InvoiceDetailScreen} from '@screens/Invoices/InvoiceDetailScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<InvoicesStackParamList>();

export function InvoicesNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="InvoiceTabs" component={InvoicesTabsScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
    </Stack.Navigator>
  );
}
