import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type Shape =
  | { p: string; fill?: boolean }
  | { c: [number, number, number]; fill?: boolean }
  | { r: [number, number, number, number, number]; fill?: boolean };

const ICONS = {
  back: [{ p: 'M15 18l-6-6 6-6' }],
  'chevron-right': [{ p: 'M9 18l6-6-6-6' }],
  'chevron-down': [{ p: 'M6 9l6 6 6-6' }],
  search: [{ c: [11, 11, 7] }, { p: 'M20.5 20.5l-4.5-4.5' }],
  home: [{ p: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' }],
  bag: [{ p: 'M5.5 7.5h13l1 13h-15z' }, { p: 'M9 7.5a3 3 0 0 1 6 0' }],
  receipt: [{ p: 'M6 3h12v18l-3-2-3 2-3-2-3 2z' }, { p: 'M9 8h6M9 12h6M9 16h3' }],
  user: [{ c: [12, 8, 4] }, { p: 'M4 21a8 8 0 0 1 16 0' }],
  users: [{ c: [9, 8, 3.5] }, { p: 'M2.5 20a6.5 6.5 0 0 1 13 0' }, { p: 'M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6' }],
  pin: [{ p: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z' }, { c: [12, 9.5, 2.5] }],
  star: [{ p: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z', fill: true }],
  'star-outline': [{ p: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z' }],
  clock: [{ c: [12, 12, 9] }, { p: 'M12 7v5l3 2' }],
  bike: [{ c: [5.5, 16.5, 3.5] }, { c: [18.5, 16.5, 3.5] }, { p: 'M5.5 16.5L9 9h5l4.5 7.5M9 9L7.5 6H5M14 9l1.2-3H18' }],
  check: [{ p: 'M5 12.5l4.5 4.5L19 7.5' }],
  x: [{ p: 'M6 6l12 12M18 6L6 18' }],
  plus: [{ p: 'M12 5v14M5 12h14' }],
  minus: [{ p: 'M5 12h14' }],
  phone: [{ p: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z' }],
  cash: [{ r: [2, 6, 20, 12, 2] }, { c: [12, 12, 2.5] }, { p: 'M6 9.5v.01M18 14.5v.01' }],
  card: [{ r: [2, 5, 20, 14, 2] }, { p: 'M2 10h20M6 15h4' }],
  zap: [{ p: 'M13 2L4 14h7l-1 8 9-12h-7z' }],
  tag: [{ p: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z' }, { c: [7.5, 7.5, 1.5] }],
  percent: [{ p: 'M19 5L5 19' }, { c: [6.5, 6.5, 2.5] }, { c: [17.5, 17.5, 2.5] }],
  bell: [{ p: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z' }, { p: 'M10 21h4' }],
  store: [{ p: 'M4 9l1.5-5h13L20 9M4 9h16M5 9v11h14V9M9.5 20v-6h5v6' }],
  chart: [{ p: 'M3 20h18M6 16v-5M11 16V6M16 16v-8' }],
  sliders: [{ p: 'M4 6h16M4 12h16M4 18h16' }, { c: [9, 6, 2], fill: true }, { c: [15, 12, 2], fill: true }, { c: [7, 18, 2], fill: true }],
  power: [{ p: 'M12 3v8' }, { p: 'M6.3 6.8a8 8 0 1 0 11.4 0' }],
  wallet: [{ r: [3, 6, 18, 14, 2] }, { p: 'M3 10h18M16 15h2' }],
  refresh: [{ p: 'M20 12a8 8 0 1 1-2.4-5.7L20 8.5M20 3.5v5h-5' }],
  play: [{ p: 'M7 4.5l12 7.5-12 7.5z', fill: true }],
  stop: [{ r: [6, 6, 12, 12, 2], fill: true }],
  info: [{ c: [12, 12, 9] }, { p: 'M12 11v6M12 7.5v.01' }],
  alert: [{ p: 'M12 3.5l9.5 17h-19z' }, { p: 'M12 10v4.5M12 17.5v.01' }],
  navigate: [{ p: 'M3 11l18-8-8 18-2-8z' }],
  package: [{ p: 'M3 7l9-4 9 4v10l-9 4-9-4z' }, { p: 'M3 7l9 4 9-4M12 11v10' }],
  flame: [{ p: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z' }],
  logout: [{ p: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10' }],
  grid: [{ r: [3, 3, 8, 8, 2] }, { r: [13, 3, 8, 8, 2] }, { r: [3, 13, 8, 8, 2] }, { r: [13, 13, 8, 8, 2] }],
  map: [{ p: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14' }],
  lock: [{ r: [5, 11, 14, 10, 2] }, { p: 'M8 11V7a4 4 0 0 1 8 0v4' }],
  key: [{ c: [8, 15, 4] }, { p: 'M11 12l9-9M17 6l3 3M15 8l2 2' }],
  edit: [{ p: 'M4 20h4L19 9l-4-4L4 16z' }],
  sound: [{ p: 'M4 9h4l5-4v14l-5-4H4z' }, { p: 'M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12' }],
  sparkle: [{ p: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z' }, { p: 'M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z' }],
  trash: [{ p: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5' }],
  gift: [{ r: [3, 8, 18, 5, 1] }, { p: 'M5 13v8h14v-8M12 8v13M12 8c-1.5-3-5-4-5.5-1.8C6 8 9 8 12 8zM12 8c1.5-3 5-4 5.5-1.8C18 8 15 8 12 8z' }],
  share: [{ c: [6, 12, 2.5] }, { c: [18, 6, 2.5] }, { c: [18, 18, 2.5] }, { p: 'M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6' }],
  locate: [{ c: [12, 12, 7] }, { c: [12, 12, 2.5], fill: true }, { p: 'M12 2v3M12 19v3M2 12h3M19 12h3' }],
  bank: [{ p: 'M3 9l9-5 9 5M4 9h16M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18' }],
  coin: [{ c: [12, 12, 9] }, { p: 'M9 9h6M9 12h6M11 9c2.5 0 2.5 3 0 3l3.5 4' }],
  'phone-off': [{ p: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z' }, { p: 'M3 3l18 18' }],
  repeat: [{ p: 'M4 12a7 7 0 0 1 12-5l2 2M20 12a7 7 0 0 1-12 5l-2-2' }, { p: 'M18 4v5h-5M6 20v-5h5' }],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, color = '#FFFFFF', strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const shapes: Shape[] = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {shapes.map((s, i) => {
        const common = {
          stroke: color,
          strokeWidth,
          strokeLinecap: 'round' as const,
          strokeLinejoin: 'round' as const,
          fill: s.fill ? color : 'none',
        };
        if ('p' in s) return <Path key={i} d={s.p} {...common} />;
        if ('c' in s) return <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} {...common} />;
        return <Rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} {...common} />;
      })}
    </Svg>
  );
}
