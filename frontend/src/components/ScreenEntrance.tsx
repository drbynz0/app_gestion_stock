import React, {ComponentType, useCallback, useRef} from 'react';
import {Animated, StyleSheet} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useReducedMotion} from '@hooks/useReducedMotion';

interface Props {
  children: React.ReactNode;
}

export function ScreenEntrance({children}: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useFocusEffect(
    useCallback(() => {
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }

      progress.setValue(0);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }, [progress, reduceMotion]),
  );

  return (
    <Animated.View
      style={[
        styles.root,
        {
          opacity: progress,
          transform: [
            {translateY: progress.interpolate({inputRange: [0, 1], outputRange: [8, 0]})},
          ],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

export function withScreenEntrance<P extends object>(
  Screen: ComponentType<P>,
): ComponentType<P> {
  function ScreenWithEntrance(props: P) {
    return (
      <ScreenEntrance>
        <Screen {...props} />
      </ScreenEntrance>
    );
  }

  ScreenWithEntrance.displayName = `withScreenEntrance(${Screen.displayName || Screen.name || 'Screen'})`;
  return ScreenWithEntrance;
}

const styles = StyleSheet.create({
  root: {flex: 1},
});
