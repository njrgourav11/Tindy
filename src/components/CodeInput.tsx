import React, { useEffect, useRef } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { T } from './Text';

/** N-digit code boxes backed by one hidden input. Shakes when `errorKey` changes. */
export function CodeInput({ value, onChange, length = 4, autoFocus, errorKey, label }: { value: string; onChange: (v: string) => void; length?: number; autoFocus?: boolean; errorKey?: number; label: string }) {
  const t = useTheme();
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (!errorKey) return;
    ref.current?.focus();
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }),
      withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(0, { duration: 50 }),
    );
  }, [errorKey, shake]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const digits = value.split('');
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel={label} accessibilityHint="Opens the number pad">
      <Animated.View style={[styles.row, style]}>
        {Array.from({ length }, (_, i) => {
          const filled = digits[i] !== undefined;
          const focused = i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              style={[
                styles.box,
                { backgroundColor: t.c.card, borderColor: errorKey && !value ? t.c.danger : focused ? t.c.pink : t.c.border },
              ]}
            >
              <T v="h1" w="bold">{filled ? digits[i] : ''}</T>
            </View>
          );
        })}
      </Animated.View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(s) => {
          const v = s.replace(/\D/g, '').slice(0, length);
          onChange(v);
          if (v.length === length) Keyboard.dismiss();
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus={autoFocus}
        style={styles.hidden}
        caretHidden
        accessibilityLabel={label}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  box: { width: 58, height: 64, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
