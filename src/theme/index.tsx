import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { darkPalette, lightPalette, type Palette } from './colors';

export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_800ExtraBold',
} as const;
export type FontWeightName = keyof typeof fonts;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
export const type = {
  display: { fontSize: 34, lineHeight: 40 },
  h1: { fontSize: 26, lineHeight: 32 },
  h2: { fontSize: 20, lineHeight: 26 },
  h3: { fontSize: 17, lineHeight: 22 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  tiny: { fontSize: 11, lineHeight: 14 },
} as const;
export type TypeVariant = keyof typeof type;

/** Minimum touch target in dp. */
export const TOUCH = 48;

export interface Theme {
  mode: 'dark' | 'light';
  c: Palette;
  space: typeof space;
  radius: typeof radius;
  fonts: typeof fonts;
  type: typeof type;
}

export const darkTheme: Theme = { mode: 'dark', c: darkPalette, space, radius, fonts, type };
export const lightTheme: Theme = { mode: 'light', c: lightPalette, space, radius, fonts, type };

const ThemeContext = createContext<Theme>(darkTheme);

export function ThemeProvider({ theme, children }: { theme: Theme; children: React.ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Build a themed StyleSheet once per theme. */
type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };
export function makeStyles<T extends NamedStyles<T>>(factory: (t: Theme) => T) {
  const cache = new WeakMap<Theme, T>();
  return function useStyles(): T {
    const t = useTheme();
    return useMemo(() => {
      const hit = cache.get(t);
      if (hit) return hit;
      const made = StyleSheet.create(factory(t));
      cache.set(t, made);
      return made;
    }, [t]);
  };
}

export { brand } from './colors';
export type { Palette } from './colors';
