import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTheme, type FontWeightName, type TypeVariant } from '@/theme';

export interface TProps extends TextProps {
  v?: TypeVariant;
  w?: FontWeightName;
  color?: string;
  dim?: boolean;
  faint?: boolean;
  center?: boolean;
}

/** Themed text. Figtree everywhere; scales with the OS font size up to 1.3x. */
export function T({ v = 'body', w = 'regular', color, dim, faint, center, style, ...rest }: TProps) {
  const t = useTheme();
  const c = color ?? (faint ? t.c.textFaint : dim ? t.c.textDim : t.c.text);
  const base: TextStyle = {
    fontSize: t.type[v].fontSize,
    lineHeight: t.type[v].lineHeight,
    fontFamily: t.fonts[w],
    color: c,
    textAlign: center ? 'center' : undefined,
  };
  return <RNText maxFontSizeMultiplier={1.3} {...rest} style={[base, style]} />;
}
