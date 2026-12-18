/** Small shared building blocks. */
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { TOUCH, useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

export function Card({ children, style, onPress, accent }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accent?: 'mint' | 'pink' }) {
  const t = useTheme();
  const base: ViewStyle = {
    backgroundColor: t.c.card,
    borderRadius: t.radius.lg,
    padding: t.space.lg,
    borderWidth: accent || t.mode === 'light' ? 1 : 0,
    borderColor: accent === 'mint' ? t.c.mint : accent === 'pink' ? t.c.pink : t.c.border,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, gap = 8, style, between }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; between?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, between && { justifyContent: 'space-between' }, style]}>{children}</View>;
}

export function Gap({ h = 12 }: { h?: number }) {
  return <View style={{ height: h }} />;
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.c.border, marginVertical: 12 }} />;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <Row between style={{ marginTop: 8, marginBottom: 12 }}>
      <T v="h3" w="bold">{title}</T>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12} style={{ minHeight: TOUCH, justifyContent: 'center' }}>
          <T v="small" w="semibold" color={t.c.pink}>{action}</T>
        </Pressable>
      ) : null}
    </Row>
  );
}

export type BadgeTone = 'mint' | 'pink' | 'neutral' | 'danger' | 'warn';
export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: BadgeTone; icon?: IconName }) {
  const t = useTheme();
  const m: Record<BadgeTone, [string, string]> = {
    mint: [t.c.mintSoft, t.mode === 'dark' ? t.c.mint : '#0B6B41'],
    pink: [t.c.pinkSoft, t.mode === 'dark' ? t.c.pink : '#B0186A'],
    neutral: [t.c.cardAlt, t.c.textDim],
    danger: [t.c.dangerSoft, t.c.danger],
    warn: [t.c.warnSoft, t.c.warn],
  };
  const [bg, fg] = m[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={12} color={fg} strokeWidth={2.4} /> : null}
      <T v="tiny" w="bold" color={fg} numberOfLines={1}>{label}</T>
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: React.ReactNode }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      hitSlop={{ top: 4, bottom: 4 }}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? t.c.mint : t.c.card,
          borderColor: active ? t.c.mint : t.c.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {icon}
      <T v="small" w="semibold" color={active ? t.c.onAccent : t.c.text}>{label}</T>
    </Pressable>
  );
}

/** Animated on/off switch with a 48dp target. */
export function Toggle({ value, onChange, label, tone = 'mint', disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; tone?: 'mint' | 'pink'; disabled?: boolean }) {
  const t = useTheme();
  const on = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 180 });
  }, [value, on]);
  const activeColor = tone === 'mint' ? t.c.mint : t.c.pink;
  const offColor = t.mode === 'dark' ? '#3A3A3A' : '#C8CCD2';
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [offColor, activeColor]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: on.value * 22 }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tapFeedback();
        onChange(!value);
      }}
      hitSlop={6}
      style={{ minWidth: TOUCH, minHeight: TOUCH, justifyContent: 'center', alignItems: 'flex-end', opacity: disabled ? 0.4 : 1 }}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: t.c.cardAlt }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              tapFeedback();
              onChange(o.value);
            }}
            style={[styles.segItem, active && { backgroundColor: t.mode === 'dark' ? t.c.card : '#FFFFFF' }]}
          >
            <T v="small" w={active ? 'bold' : 'medium'} color={active ? t.c.text : t.c.textDim} numberOfLines={1}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** − qty + control. */
export function Stepper({ qty, onChange, compact }: { qty: number; onChange: (q: number) => void; compact?: boolean }) {
  const t = useTheme();
  const h = compact ? 40 : TOUCH;
  return (
    <View style={[styles.stepper, { backgroundColor: t.c.mint, height: h }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Remove one" hitSlop={6} onPress={() => { tapFeedback(); onChange(qty - 1); }} style={[styles.stepBtn, { height: h }]}>
        <Icon name="minus" size={18} color={t.c.onAccent} strokeWidth={2.6} />
      </Pressable>
      <T w="bold" color={t.c.onAccent} style={{ minWidth: 18, textAlign: 'center' }} accessibilityLabel={`Quantity ${qty}`}>{qty}</T>
      <Pressable accessibilityRole="button" accessibilityLabel="Add one" hitSlop={6} onPress={() => { tapFeedback(); onChange(qty + 1); }} style={[styles.stepBtn, { height: h }]}>
        <Icon name="plus" size={18} color={t.c.onAccent} strokeWidth={2.6} />
      </Pressable>
    </View>
  );
}

/** Numeric +/- control for admin settings. */
export function NumberStepper({ value, onChange, step = 1, min = 0, max = 9999, format }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; format?: (v: number) => string }) {
  const t = useTheme();
  const btn = (name: IconName, delta: number, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={2}
      disabled={(delta < 0 && value <= min) || (delta > 0 && value >= max)}
      onPress={() => {
        tapFeedback();
        onChange(Math.max(min, Math.min(max, value + delta)));
      }}
      style={({ pressed }) => [styles.numBtn, { backgroundColor: t.c.cardAlt, opacity: pressed ? 0.7 : 1 }]}
    >
      <Icon name={name} size={18} color={t.c.text} />
    </Pressable>
  );
  return (
    <Row gap={6}>
      {btn('minus', -step, 'Decrease')}
      <T w="bold" style={{ minWidth: 54, textAlign: 'center' }}>{format ? format(value) : value}</T>
      {btn('plus', step, 'Increase')}
    </Row>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 10 }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.c.mintSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={32} color={t.mode === 'dark' ? t.c.mint : '#0B6B41'} />
      </View>
      <T v="h3" w="bold" center>{title}</T>
      {body ? <T dim center>{body}</T> : null}
      {action ? <View style={{ marginTop: 8, alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: 'mint' | 'pink' }) {
  const t = useTheme();
  const color = tone === 'mint' ? (t.mode === 'dark' ? t.c.mint : '#0B6B41') : tone === 'pink' ? (t.mode === 'dark' ? t.c.pink : '#B0186A') : t.c.text;
  return (
    <View style={{ flex: 1, minWidth: 130, backgroundColor: t.c.card, borderRadius: t.radius.lg, padding: 14, borderWidth: t.mode === 'light' ? 1 : 0, borderColor: t.c.border }}>
      <T v="small" dim numberOfLines={1}>{label}</T>
      <T v="h2" w="extrabold" color={color} numberOfLines={1} adjustsFontSizeToFit>{value}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: 999, borderWidth: 1 },
  track: { width: 50, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
  seg: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 2 },
  stepBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  numBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
