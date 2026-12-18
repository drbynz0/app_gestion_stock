import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {ProductsStackParamList} from '@app-types/navigation';
import {ProductListScreen} from '@screens/Products/ProductListScreen';
import {ProductDetailScreen} from '@screens/Products/ProductDetailScreen';
import {ProductFormScreen} from '@screens/Products/ProductFormScreen';
import {CategoryListScreen} from '@screens/Categories/CategoryListScreen';
import {CategoryFormScreen} from '@screens/Categories/CategoryFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<ProductsStackParamList>();

export function ProductsNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="ProductList" component={ProductListScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="ProductForm" component={ProductFormScreen} />
      <Stack.Screen name="CategoryList" component={CategoryListScreen} />
      <Stack.Screen name="CategoryForm" component={CategoryFormScreen} />
    </Stack.Navigator>
  );
}

