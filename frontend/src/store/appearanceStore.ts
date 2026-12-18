import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppearanceState {
  darkMode: boolean;
  setDarkMode: (darkMode: boolean) => void;
}

export const useAppearanceStore = create<AppearanceState>()(
  persist(
    set => ({
      darkMode: true,
      setDarkMode: darkMode => set({darkMode}),
    }),
    {

      name: 'appearance-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);