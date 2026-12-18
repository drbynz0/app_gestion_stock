import {useCallback, useRef, useState} from 'react';
import {NativeScrollEvent, NativeSyntheticEvent} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

/** Hide floating chrome while moving down a page and restore it on upward scroll. */
export function useScrollVisibility() {
  const [visible, setVisible] = useState(true);
  const lastOffset = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = null;
  }, []);

  useFocusEffect(useCallback(() => {
    clearIdleTimer();
    lastOffset.current = 0;
    setVisible(true);
    return clearIdleTimer;
  }, [clearIdleTimer]));

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = Math.max(0, event.nativeEvent.contentOffset.y);
    const delta = offset - lastOffset.current;

    if (offset <= 8 || delta < -6) setVisible(true);
    else if (delta > 6) setVisible(false);

    lastOffset.current = offset;
    clearIdleTimer();
    if (offset > 8) {
      idleTimer.current = setTimeout(() => setVisible(true), 850);
    }
  }, [clearIdleTimer]);

  return {visible, onScroll};
}
