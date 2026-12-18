/**
 * Flat dish illustrations drawn with react-native-svg. No images, no emoji.
 * Each drawing sits in a 100 x 100 box.
 */
import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { DishArtKind } from '@/logic/types';

const C = {
  bowl: '#3B2A20', bowlRim: '#5A4030', plate: '#E9E4DA', plateIn: '#D8D1C4', steel: '#C9CED4', steelIn: '#AEB4BB',
  rice: '#F6EBD2', saffron: '#F2A23A', brown: '#9A5A2C', darkBrown: '#6E3B1A', gravy: '#D9531E', gravyDark: '#B23F12',
  cream: '#FFF4E0', green: '#4CAF50', leaf: '#2E8B3E', yellow: '#F7C948', red: '#E2412E', white: '#FFFFFF', pink: '#FF8FC7',
  mint: '#98F5C8', lemon: '#F5E050', crust: '#E0A04C', cheese: '#F9D56E', bun: '#E5A24A', patty: '#5B3216',
};

function Bowl({ children, fill = C.bowl }: { children?: React.ReactNode; fill?: string }) {
  return (
    <G>
      <Ellipse cx={50} cy={86} rx={30} ry={5} fill="#000" opacity={0.25} />
      <Path d="M12 50h76c0 20-17 34-38 34S12 70 12 50z" fill={fill} />
      <Ellipse cx={50} cy={50} rx={38} ry={10} fill={C.bowlRim} />
      {children}
    </G>
  );
}

function Plate({ children, fill = C.plate, inner = C.plateIn }: { children?: React.ReactNode; fill?: string; inner?: string }) {
  return (
    <G>
      <Ellipse cx={50} cy={58} rx={44} ry={30} fill={fill} />
      <Ellipse cx={50} cy={57} rx={36} ry={23} fill={inner} />
      {children}
    </G>
  );
}

/** Typed point lists for the drawings. */
const P = (a: (number | string)[][]) => a as [number, number, string][];

const ART: Record<DishArtKind, () => React.ReactElement> = {
  biryani: () => (
    <Bowl>
      <Path d="M18 50c4-16 18-24 32-24s28 8 32 24z" fill={C.rice} />
      {P([[30, 40], [42, 34], [56, 38], [66, 44], [38, 45], [50, 43]]).map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={3} ry={1.6} fill={C.saffron} />
      ))}
      <Path d="M54 30c8-4 18 2 16 10-2 6-10 6-14 2-3-3-5-9-2-12z" fill={C.brown} />
      <Rect x={66} y={24} width={4} height={10} rx={2} fill={C.cream} transform="rotate(35 68 29)" />
      <Path d="M30 30c4-4 9-2 9 2-4 2-7 1-9-2z" fill={C.leaf} />
    </Bowl>
  ),
  rice: () => (
    <Bowl>
      <Path d="M20 50c4-14 16-22 30-22s26 8 30 22z" fill={C.rice} />
      <Path d="M60 30c6-6 12-4 14 0" stroke={C.green} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Circle cx={40} cy={38} r={1.4} fill="#C9B99A" />
      <Circle cx={50} cy={34} r={1.4} fill="#C9B99A" />
    </Bowl>
  ),
  thali: () => (
    <G>
      <Ellipse cx={50} cy={90} rx={36} ry={4} fill="#000" opacity={0.25} />
      <Circle cx={50} cy={52} r={44} fill={C.steel} />
      <Circle cx={50} cy={52} r={38} fill={C.steelIn} />
      <Circle cx={30} cy={34} r={11} fill={C.steel} />
      <Circle cx={30} cy={34} r={8.5} fill={C.yellow} />
      <Circle cx={55} cy={26} r={11} fill={C.steel} />
      <Circle cx={55} cy={26} r={8.5} fill={C.leaf} />
      <Circle cx={76} cy={42} r={11} fill={C.steel} />
      <Circle cx={76} cy={42} r={8.5} fill={C.gravy} />
      <Path d="M30 72c2-12 10-18 20-18s18 6 20 18z" fill={C.rice} />
      <Circle cx={74} cy={68} r={9} fill="#E8C27A" />
      <Circle cx={72} cy={66} r={1.2} fill={C.brown} />
      <Circle cx={77} cy={70} r={1.2} fill={C.brown} />
    </G>
  ),
  curry: () => (
    <Bowl>
      <Ellipse cx={50} cy={50} rx={33} ry={7.5} fill={C.gravy} />
      <Path d="M36 49c6-3 12 3 20 0s10-2 12 0" stroke={C.cream} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Circle cx={42} cy={47} r={4} fill={C.gravyDark} />
      <Circle cx={60} cy={51} r={4} fill={C.gravyDark} />
      <Path d="M48 44l3-3M52 52l3-2M30 51l3-2" stroke={C.leaf} strokeWidth={2.4} strokeLinecap="round" />
    </Bowl>
  ),
  paneer: () => (
    <Plate>
      <Path d="M12 70L88 40" stroke="#8C6B4A" strokeWidth={2.5} strokeLinecap="round" />
      {P([[26, 64, C.cream], [40, 58, C.red], [52, 54, C.cream], [64, 49, C.green], [76, 45, C.cream]]).map(([x, y, f], i) => (
        <Rect key={i} x={(x as number) - 6} y={(y as number) - 6} width={12} height={12} rx={2.5} fill={f as string} transform={`rotate(-22 ${x} ${y})`} />
      ))}
      <Path d="M22 62l6-2M48 52l6-2M72 43l6-2" stroke={C.darkBrown} strokeWidth={2} strokeLinecap="round" />
    </Plate>
  ),
  kebab: () => (
    <Plate>
      <Path d="M28 50c0-10 14-14 22-8 8-6 22-2 20 8 4 8-6 16-14 12-6 6-20 4-22-2-8 0-10-8-6-10z" fill="#D7562B" />
      <Path d="M36 50c4-2 8 0 10 2M54 48c4 0 6 2 8 4" stroke="#8E2E10" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Ellipse cx={74} cy={68} rx={7} ry={5} fill={C.lemon} />
      <Ellipse cx={26} cy={68} rx={8} ry={4} fill="none" stroke="#E7B7D9" strokeWidth={2.5} />
      <Path d="M44 66l3-3M56 66l3-3" stroke={C.leaf} strokeWidth={2.4} strokeLinecap="round" />
    </Plate>
  ),
  fish: () => (
    <Plate>
      <Path d="M18 56c10-14 34-16 50-4l14-10v24l-14-10c-16 12-40 10-50 0z" fill="#C8782E" />
      <Circle cx={28} cy={54} r={2.6} fill="#2B1A10" />
      <Path d="M38 48c4 4 4 10 0 14M48 47c4 5 4 12 0 16" stroke="#8A4A16" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Path d="M66 72a8 8 0 0 1 14 0z" fill={C.lemon} />
      <Ellipse cx={30} cy={74} rx={7} ry={3.5} fill="none" stroke="#E7B7D9" strokeWidth={2.5} />
    </Plate>
  ),
  prawn: () => (
    <Bowl>
      <Ellipse cx={50} cy={50} rx={33} ry={7.5} fill="#F0B04A" />
      {P([[36, 44], [52, 40], [64, 46]]).map(([x, y], i) => (
        <Path key={i} d={`M${x} ${y}a7 7 0 1 1 8 7`} stroke="#F26B4A" strokeWidth={5} fill="none" strokeLinecap="round" />
      ))}
      <Path d="M42 54l3-2M58 54l3-2" stroke={C.leaf} strokeWidth={2.4} strokeLinecap="round" />
    </Bowl>
  ),
  dosa: () => (
    <Plate>
      <Path d="M10 60L80 40c6 4 6 16 0 22z" fill="#E1A646" />
      <Path d="M24 56l52-14M30 59l46-12" stroke="#B9791F" strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx={30} cy={72} r={7} fill={C.cream} />
      <Circle cx={48} cy={76} r={7} fill="#D9452E" />
      <Circle cx={66} cy={73} r={7} fill="#7DBE6A" />
    </Plate>
  ),
  momo: () => (
    <G>
      <Ellipse cx={50} cy={88} rx={34} ry={5} fill="#000" opacity={0.25} />
      <Ellipse cx={50} cy={60} rx={42} ry={26} fill="#A97A45" />
      <Ellipse cx={50} cy={56} rx={36} ry={20} fill="#C99A5E" />
      {P([[34, 52], [50, 46], [66, 52], [42, 64], [60, 64]]).map(([x, y], i) => (
        <G key={i}>
          <Path d={`M${x - 9} ${y + 4}c0-10 18-10 18 0z`} fill={C.cream} />
          <Path d={`M${x - 3} ${y - 4}l3 4 3-4`} stroke="#D8CBB4" strokeWidth={1.6} fill="none" />
        </G>
      ))}
      <Circle cx={84} cy={30} r={9} fill="#D9452E" />
    </G>
  ),
  noodles: () => (
    <Bowl>
      <Ellipse cx={50} cy={50} rx={33} ry={7.5} fill="#E9C06A" />
      <Path d="M24 50c6-6 10 6 16 0s10 6 16 0 10 6 16 0" stroke="#C99A3A" strokeWidth={2.4} fill="none" />
      <Path d="M30 46c6-6 10 6 16 0s10 6 16 0" stroke="#C99A3A" strokeWidth={2.4} fill="none" />
      <Circle cx={40} cy={48} r={2.4} fill={C.green} />
      <Circle cx={60} cy={50} r={2.4} fill={C.red} />
      <Path d="M60 10L74 46M70 8L80 44" stroke="#C69C6D" strokeWidth={3.4} strokeLinecap="round" />
    </Bowl>
  ),
  pizza: () => (
    <G>
      <Ellipse cx={50} cy={90} rx={36} ry={4} fill="#000" opacity={0.25} />
      <Circle cx={50} cy={52} r={42} fill={C.crust} />
      <Circle cx={50} cy={52} r={35} fill="#D2452B" />
      <Path d="M22 50c6-10 12 4 20-4s14 6 22-2 10 8 14 6c-2 14-14 26-28 26S20 66 22 50z" fill={C.cheese} />
      {P([[36, 40], [62, 36], [44, 62], [66, 60], [52, 50]]).map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={5} fill="#B3261E" />
      ))}
      <Path d="M50 52L50 10M50 52L86 70M50 52L14 70" stroke={C.crust} strokeWidth={1.6} />
      <Path d="M40 52l3-2M58 46l3-2" stroke={C.leaf} strokeWidth={2.4} strokeLinecap="round" />
    </G>
  ),
  burger: () => (
    <G>
      <Ellipse cx={50} cy={90} rx={32} ry={4} fill="#000" opacity={0.25} />
      <Path d="M16 44c0-18 16-28 34-28s34 10 34 28z" fill={C.bun} />
      {P([[34, 28], [48, 24], [62, 30], [42, 36], [58, 38]]).map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={2.4} ry={1.3} fill={C.cream} />
      ))}
      <Path d="M14 48c6-4 10 4 16 0s10 4 16 0 10 4 16 0 10 4 16 0 8 2 8 2v4H14z" fill={C.green} />
      <Path d="M18 56h64l-4 8H22z" fill={C.cheese} />
      <Rect x={16} y={58} width={68} height={12} rx={6} fill={C.patty} />
      <Path d="M18 74h64c0 8-6 12-14 12H32c-8 0-14-4-14-12z" fill={C.bun} />
    </G>
  ),
  roll: () => (
    <Plate>
      <G transform="rotate(-20 50 54)">
        <Rect x={18} y={42} width={58} height={24} rx={12} fill="#E7C08A" />
        <Path d="M28 42v24M40 42v24M52 42v24" stroke="#CFA066" strokeWidth={1.6} />
        <Ellipse cx={76} cy={54} rx={7} ry={12} fill="#D9531E" />
        <Circle cx={76} cy={50} r={2.6} fill={C.green} />
        <Circle cx={74} cy={58} r={2.4} fill={C.cream} />
      </G>
      <Ellipse cx={30} cy={74} rx={6} ry={3.5} fill="#7DBE6A" />
    </Plate>
  ),
  chaat: () => (
    <Plate fill="#5C8C3A" inner="#6FA548">
      {P([[34, 52], [50, 46], [66, 52], [42, 64], [60, 64]]).map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={9} fill="#E2B45E" />
      ))}
      <Path d="M28 52c8-6 16 6 24 0s14 6 20 2M34 64c8-4 14 4 26 0" stroke={C.white} strokeWidth={4} fill="none" strokeLinecap="round" />
      {P([[38, 48], [56, 58], [46, 68], [64, 48], [30, 60]]).map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={2} fill="#C2185B" />
      ))}
      {P([[44, 54], [52, 62], [60, 56], [36, 58]]).map(([x, y], i) => (
        <Rect key={i} x={x} y={y} width={5} height={1.6} rx={0.8} fill={C.yellow} />
      ))}
    </Plate>
  ),
  sweet: () => (
    <Bowl fill="#7A5A3A">
      <Ellipse cx={50} cy={50} rx={33} ry={7.5} fill="#F3D9A4" />
      {P([[34, 44], [50, 40], [66, 44], [50, 50]]).map(([x, y], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={9} fill="#FFF8EC" />
          <Circle cx={(x as number) - 3} cy={(y as number) - 3} r={2.4} fill={C.white} />
        </G>
      ))}
    </Bowl>
  ),
  chhenapoda: () => (
    <Plate>
      <Path d="M22 48l50-14 10 20-50 18z" fill="#E5B56A" />
      <Path d="M22 48l50-14 4 8-50 16z" fill="#8A4A16" />
      <Path d="M32 72l50-18v8L32 80z" fill="#C98D45" />
      <Path d="M22 48l10 24v8L22 56z" fill="#B97A35" />
      <Circle cx={44} cy={56} r={1.6} fill="#C98D45" />
      <Circle cx={58} cy={52} r={1.6} fill="#C98D45" />
      <Path d="M70 70l4-3M26 64l3-2" stroke={C.pink} strokeWidth={2.4} strokeLinecap="round" />
    </Plate>
  ),
  lassi: () => (
    <G>
      <Ellipse cx={50} cy={92} rx={20} ry={3} fill="#000" opacity={0.25} />
      <Path d="M30 22h40l-6 66H36z" fill="#F4F1EA" opacity={0.95} />
      <Path d="M32 34h36l-5 52H37z" fill="#FBE3C4" />
      <Path d="M30 26c4-6 8-4 10-8 4 4 8 2 12 0 2 4 8 6 12 2 4 2 6 4 6 6H30z" fill={C.white} />
      <Path d="M56 6L50 40" stroke={C.pink} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={44} cy={24} r={2} fill={C.saffron} />
      <Circle cx={58} cy={22} r={2} fill={C.green} />
    </G>
  ),
};

export const DishArt = memo(function DishArt({ kind, size = 64 }: { kind: DishArtKind; size?: number }) {
  const Draw = ART[kind] ?? ART.thali;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Draw />
    </Svg>
  );
});
