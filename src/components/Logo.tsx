import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP } from '@/config';
import { brand } from '@/theme';
import { T } from './Text';

/** Brand mark: a pink plate with a mint bite. */
export function LogoMark({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={30} fill={brand.pink} />
      <Circle cx={54} cy={14} r={12} fill={brand.mint} />
      <Path d="M22 22h20M32 22v22c0 3 2 4 5 4" stroke={brand.onAccent} strokeWidth={6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export function Logo({ size = 40, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.25 }}>
      <LogoMark size={size} />
      <T w="extrabold" color={color} style={{ fontSize: size * 0.8, lineHeight: size }}>{APP.name}</T>
    </View>
  );
}
