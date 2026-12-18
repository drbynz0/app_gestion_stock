import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {DiscountsStackParamList} from '@app-types/navigation';
import {DiscountListScreen} from '@screens/Discounts/DiscountListScreen';
import {DiscountFormScreen} from '@screens/Discounts/DiscountFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<DiscountsStackParamList>();

export function DiscountsNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="DiscountList" component={DiscountListScreen} />
      <Stack.Screen name="DiscountForm" component={DiscountFormScreen} />
    </Stack.Navigator>
  );
}

