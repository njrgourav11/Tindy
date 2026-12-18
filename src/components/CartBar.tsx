import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { Icon } from './Icon';
import { T } from './Text';

/** Sticky "View cart" bar. */
export function CartBar({ count, total, name }: { count: number; total: number; name: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View cart, ${count} items, ₹${total}`}
      onPress={() => {
        tapFeedback();
        router.push('/customer/cart');
      }}
      style={({ pressed }) => [styles.cartBar, { backgroundColor: t.c.pink, opacity: pressed ? 0.9 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <T w="extrabold" color={t.c.onAccent}>{count} item{count > 1 ? 's' : ''} · ₹{total}</T>
        <T v="tiny" w="semibold" color={t.c.onAccent} numberOfLines={1} style={{ opacity: 0.75 }}>From {name}</T>
      </View>
      <T w="extrabold" color={t.c.onAccent}>View cart</T>
      <Icon name="bag" size={20} color={t.c.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8 },
});
