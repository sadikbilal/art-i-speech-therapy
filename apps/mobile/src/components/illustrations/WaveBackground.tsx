import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Circle, Ellipse } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Props {
  color1: string;
  color2: string;
  height?: number;
  variant?: 'wave' | 'blob' | 'curve';
  decorations?: boolean;
}

export function WaveBackground({
  color1,
  color2,
  height = 280,
  variant = 'wave',
  decorations = true,
}: Props) {
  const w = SCREEN_WIDTH;

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Svg
        width={w}
        height={height}
        viewBox={`0 0 ${w} ${height}`}
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <SvgGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color1} />
            <Stop offset="1" stopColor={color2} />
          </SvgGradient>
        </Defs>

        {/* Main fill */}
        {variant === 'wave' && (
          <Path
            d={`M0 0 L${w} 0 L${w} ${height - 40} Q${w * 0.75} ${height} ${w * 0.5} ${height - 30} Q${w * 0.25} ${height - 60} 0 ${height - 20} Z`}
            fill="url(#bg)"
          />
        )}
        {variant === 'blob' && (
          <Path
            d={`M0 0 L${w} 0 L${w} ${height - 50} C${w * 0.8} ${height - 10} ${w * 0.6} ${height + 20} ${w * 0.4} ${height - 20} C${w * 0.2} ${height - 50} 0 ${height - 30} 0 ${height - 50} Z`}
            fill="url(#bg)"
          />
        )}
        {variant === 'curve' && (
          <Path
            d={`M0 0 L${w} 0 L${w} ${height - 60} Q${w * 0.5} ${height + 20} 0 ${height - 60} Z`}
            fill="url(#bg)"
          />
        )}

        {/* Decorative floating circles */}
        {decorations && (
          <>
            <Circle cx={w * 0.85} cy={height * 0.25} r="40" fill="rgba(255,255,255,0.08)" />
            <Circle cx={w * 0.9} cy={height * 0.55} r="24" fill="rgba(255,255,255,0.06)" />
            <Circle cx={w * 0.12} cy={height * 0.7} r="32" fill="rgba(255,255,255,0.06)" />
            <Ellipse cx={w * 0.5} cy={height * 0.1} rx="60" ry="30" fill="rgba(255,255,255,0.05)" />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});
