import React from 'react';
import {View, StyleSheet} from 'react-native';
import Svg, {Path, Defs, LinearGradient, Stop} from 'react-native-svg';

interface Props {
  data?: number[];
  color?: string;
  width?: number;
  height?: number;
  showGradient?: boolean;
  strokeWidth?: number;
}

export function SparklineChart({
  data = [40, 45, 42, 58, 52, 65, 60, 75, 70, 88, 85, 95],
  color = '#6fc6e0',
  width = 120,
  height = 40,
  showGradient = true,
  strokeWidth = 2,
}: Props) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 8) - 4;
    return {x, y};
  });

  // Build SVG path with smooth bezier curves
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const mx = (p0.x + p1.x) / 2;
    pathD += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const fillD = `${pathD} L ${width} ${height} L 0 ${height} Z`;
  const gradientId = `grad_${Math.abs(color.split('').reduce((a, b) => (a << 5) - a + b.charCodeAt(0), 0))}`;

  return (
    <View style={[styles.container, {width, height}]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>
        {showGradient && <Path d={fillD} fill={`url(#${gradientId})`} />}
        <Path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
