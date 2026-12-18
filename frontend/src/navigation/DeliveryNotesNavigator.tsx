import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {DeliveryNotesStackParamList} from '@app-types/navigation';
import {DeliveryNoteListScreen} from '@screens/DeliveryNotes/DeliveryNoteListScreen';
import {DeliveryNoteDetailScreen} from '@screens/DeliveryNotes/DeliveryNoteDetailScreen';
import {DeliveryNoteFormScreen} from '@screens/DeliveryNotes/DeliveryNoteFormScreen';
import {useStackScreenOptions} from './stackScreenOptions';

const Stack = createNativeStackNavigator<DeliveryNotesStackParamList>();

export function DeliveryNotesNavigator() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator id={undefined} screenOptions={screenOptions}>
      <Stack.Screen name="DeliveryNoteList" component={DeliveryNoteListScreen} />
      <Stack.Screen name="DeliveryNoteDetail" component={DeliveryNoteDetailScreen} />
      <Stack.Screen name="DeliveryNoteForm" component={DeliveryNoteFormScreen} />
    </Stack.Navigator>
  );
}

