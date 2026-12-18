import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { TOUCH, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

export type ButtonVariant = 'primary' | 'mint' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  block?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

export function tapFeedback() {
  Haptics.selectionAsync().catch(() => undefined);
}

export function Button({ label, onPress, variant = 'primary', icon, iconRight, disabled, loading, small, block = true, style, accessibilityHint, testID }: ButtonProps) {
  const t = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: t.c.pink, fg: t.c.onAccent },
    mint: { bg: t.c.mint, fg: t.c.onAccent },
    secondary: { bg: t.c.cardAlt, fg: t.c.text, border: t.c.border },
    ghost: { bg: 'transparent', fg: t.c.text, border: t.c.border },
    danger: { bg: t.c.dangerSoft, fg: t.c.danger },
  };
  const p = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        tapFeedback();
        onPress?.();
      }}
      hitSlop={small ? 4 : 0}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: small ? 40 : 52,
          paddingHorizontal: small ? 14 : 20,
          backgroundColor: p.bg,
          borderColor: p.border ?? p.bg,
          borderWidth: p.border ? 1 : 0,
          opacity: inactive ? 0.45 : pressed ? 0.85 : 1,
          alignSelf: block ? 'stretch' : 'flex-start',
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        small && { minWidth: TOUCH },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={small ? 16 : 20} color={p.fg} /> : null}
          <T v={small ? 'small' : 'body'} w="bold" color={p.fg} numberOfLines={1}>
            {label}
          </T>
          {iconRight ? <Icon name={iconRight} size={small ? 16 : 20} color={p.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

/** Square icon-only button with a 48dp target. */
export function IconButton({ name, onPress, label, color, bg, size = 22, badge }: { name: IconName; onPress: () => void; label: string; color?: string; bg?: string; size?: number; badge?: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [styles.icon, { backgroundColor: bg ?? t.c.card, opacity: pressed ? 0.7 : 1 }]}
    >
      <Icon name={name} size={size} color={color ?? t.c.text} />
      {badge ? (
        <View style={[styles.badge, { backgroundColor: t.c.pink }]}>
          <T v="tiny" w="bold" color={t.c.onAccent}>{badge > 9 ? '9+' : badge}</T>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: TOUCH, height: TOUCH, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
