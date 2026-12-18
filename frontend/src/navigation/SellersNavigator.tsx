import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SellersStackParamList} from '@app-types/navigation';
import {SellersScreen} from '@screens/Sellers/SellersScreen';
import {SellerDetailScreen} from '@screens/Sellers/SellerDetailScreen';
import {SellerFormScreen} from '@screens/Sellers/SellerFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<SellersStackParamList>();

export function SellersNavigator() {
  const screenOptions = useStackScreenOptions();
  return <Stack.Navigator id={undefined} screenOptions={screenOptions}>
    <Stack.Screen name="SellerList" component={SellersScreen} />
    <Stack.Screen name="SellerDetail" component={SellerDetailScreen} />
    <Stack.Screen name="SellerForm" component={SellerFormScreen} />
  </Stack.Navigator>;
}

