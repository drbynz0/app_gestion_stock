import React, {useEffect, useMemo, useRef, useState} from 'react';
import {PanResponder, StyleSheet, View} from 'react-native';
import Svg, {Circle, Defs, LinearGradient, Rect, Stop} from 'react-native-svg';

type HSV = {h: number; s: number; v: number};
type Props = {value: string; onChange: (hex: string) => void};
type Size = {width: number; height: number};

let pickerSequence = 0;

function parseHex(hex: string) {
  const raw = hex.trim().replace(/^#/, '');
  const normalized = raw.length === 3 ? raw.split('').map(char => char + char).join('') : raw;
  if (!/^[\da-f]{6}$/i.test(normalized)) return null;
  return {
    r: parseInt(normalized.slice(0, 2), 16) / 255,
    g: parseInt(normalized.slice(2, 4), 16) / 255,
    b: parseInt(normalized.slice(4, 6), 16) / 255,
  };
}

function hexToHsv(hex: string): HSV {
  const rgb = parseHex(hex);
  if (!rgb) return {h: 196, s: 0.56, v: 0.87};
  const max = Math.max(rgb.r, rgb.g, rgb.b);
  const min = Math.min(rgb.r, rgb.g, rgb.b);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === rgb.r) h = 60 * (((rgb.g - rgb.b) / delta) % 6);
    else if (max === rgb.g) h = 60 * ((rgb.b - rgb.r) / delta + 2);
    else h = 60 * ((rgb.r - rgb.g) / delta + 4);
  }
  return {h: (h + 360) % 360, s: max === 0 ? 0 : delta / max, v: max};
}

function hsvToHex({h, s, v}: HSV) {
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - chroma;
  let rgb: [number, number, number];
  if (h < 60) rgb = [chroma, x, 0];
  else if (h < 120) rgb = [x, chroma, 0];
  else if (h < 180) rgb = [0, chroma, x];
  else if (h < 240) rgb = [0, x, chroma];
  else if (h < 300) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return `#${rgb.map(channel => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function hsvToHueHex(h: number) {
  return hsvToHex({h, s: 1, v: 1});
}

export function DynamicColorPicker({value, onChange}: Props) {
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [squareSize, setSquareSize] = useState<Size>({width: 1, height: 1});
  const [hueHeight, setHueHeight] = useState(1);
  const hueRef = useRef(hsv.h);
  const [gradients] = useState(() => `dynamic-product-color-${++pickerSequence}`);

  useEffect(() => {
    const next = hexToHsv(value);
    hueRef.current = next.h;
    setHsv(next);
  }, [value]);

  const commit = (next: HSV) => {
    hueRef.current = next.h;
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const squareResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => {
      commit({
        h: hueRef.current,
        s: Math.max(0, Math.min(1, event.nativeEvent.locationX / squareSize.width)),
        v: 1 - Math.max(0, Math.min(1, event.nativeEvent.locationY / squareSize.height)),
      });
    },
    onPanResponderMove: event => {
      commit({
        h: hueRef.current,
        s: Math.max(0, Math.min(1, event.nativeEvent.locationX / squareSize.width)),
        v: 1 - Math.max(0, Math.min(1, event.nativeEvent.locationY / squareSize.height)),
      });
    },
  }), [squareSize.height, squareSize.width]);

  const hueResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => commit({
      h: Math.max(0, Math.min(359.99, event.nativeEvent.locationY / hueHeight * 360)),
      s: hsv.s,
      v: hsv.v,
    }),
    onPanResponderMove: event => commit({
      h: Math.max(0, Math.min(359.99, event.nativeEvent.locationY / hueHeight * 360)),
      s: hsv.s,
      v: hsv.v,
    }),
  }), [hsv.s, hsv.v, hueHeight]);

  const hueColor = hsvToHueHex(hsv.h);
  const markerX = hsv.s * 360;
  const markerY = (1 - hsv.v) * 200;
  const hueMarkerY = hsv.h / 360 * 200;

  return (
    <View style={styles.row}>
      <View
        style={styles.square}
        onLayout={event => setSquareSize({width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height})}
        {...squareResponder.panHandlers}>
        <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 360 200" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`${gradients}-white`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id={`${gradients}-black`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
              <Stop offset="100%" stopColor="#000000" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="360" height="200" fill={hueColor} />
          <Rect width="360" height="200" fill={`url(#${gradients}-white)`} />
          <Rect width="360" height="200" fill={`url(#${gradients}-black)`} />
          <Circle cx={markerX} cy={markerY} r="8" fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth="4" />
          <Circle cx={markerX} cy={markerY} r="8" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </Svg>
      </View>

      <View
        style={styles.hueTrack}
        onLayout={event => setHueHeight(event.nativeEvent.layout.height)}
        {...hueResponder.panHandlers}>
        <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 32 200" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`${gradients}-hue`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FF0000" />
              <Stop offset="16.7%" stopColor="#FFFF00" />
              <Stop offset="33.3%" stopColor="#00FF00" />
              <Stop offset="50%" stopColor="#00FFFF" />
              <Stop offset="66.7%" stopColor="#0000FF" />
              <Stop offset="83.3%" stopColor="#FF00FF" />
              <Stop offset="100%" stopColor="#FF0000" />
            </LinearGradient>
          </Defs>
          <Rect width="32" height="200" fill={`url(#${gradients}-hue)`} />
          <Rect x="2" y={Math.max(1, hueMarkerY - 2)} width="28" height="4" fill="none" stroke="rgba(0,0,0,0.7)" strokeWidth="3" />
          <Rect x="2" y={Math.max(1, hueMarkerY - 2)} width="28" height="4" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {width: '100%', height: 190, flexDirection: 'row', gap: 8},
  square: {flex: 1, overflow: 'hidden', borderRadius: 6, backgroundColor: '#0A0A0A'},
  hueTrack: {width: 30, overflow: 'hidden', borderRadius: 4},
});
