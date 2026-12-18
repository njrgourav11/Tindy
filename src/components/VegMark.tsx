import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { brand } from '@/theme';

/**
 * Standard Indian food symbols: green square with a dot for veg,
 * brown-red square with a triangle for non-veg. Drawn on white so they
 * read on both dark and light backgrounds.
 */
export function VegMark({ veg, size = 16 }: { veg: boolean; size?: number }) {
  const color = veg ? brand.veg : brand.nonVeg;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityLabel={veg ? 'Vegetarian' : 'Non-vegetarian'}>
      <Rect x={0.75} y={0.75} width={14.5} height={14.5} rx={2} fill="#FFFFFF" stroke={color} strokeWidth={1.5} />
      {veg ? <Circle cx={8} cy={8} r={3.6} fill={color} /> : <Path d="M8 4.2l4 7H4z" fill={color} />}
    </Svg>
  );
}
