import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { addDishToCart } from '@/hooks/useAddToCart';
import type { Dish } from '@/logic/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { DishArt } from './DishArt';
import { Icon } from './Icon';
import { T } from './Text';
import { VegMark } from './VegMark';
import { Badge, Row, Stepper } from './ui';

export function AddButton({ dish, disabled }: { dish: Dish; disabled?: boolean }) {
  const t = useTheme();
  const qty = useStore((s) => (s.cart.restaurantId === dish.restaurantId ? s.cart.items[dish.id] ?? 0 : 0));
  const setQty = useStore((s) => s.setQty);
  if (qty > 0) return <Stepper qty={qty} onChange={(q) => setQty(dish.id, q)} compact />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${dish.name}`}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        tapFeedback();
        addDishToCart(dish.restaurantId, dish.id);
      }}
      style={({ pressed }) => [styles.add, { backgroundColor: t.c.bg, borderColor: t.c.mint, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}
    >
      <T w="extrabold" color={t.c.mint}>ADD</T>
      <Icon name="plus" size={14} color={t.c.mint} strokeWidth={3} />
    </Pressable>
  );
}

export function DishRow({ dish, orderable, subtitle }: { dish: Dish; orderable: boolean; subtitle?: string }) {
  const t = useTheme();
  const soldOut = useStore((s) => !!s.outOfStock[dish.id]);
  return (
    <View style={[styles.row, { borderBottomColor: t.c.border }]}>
      <View style={{ flex: 1, gap: 4, paddingRight: 12 }}>
        <Row gap={6}>
          <VegMark veg={dish.veg} size={14} />
          {dish.bestseller ? <Badge label="Bestseller" tone="pink" /> : null}
          {dish.spicy ? <Icon name="flame" size={14} color={t.c.danger} /> : null}
        </Row>
        <T w="bold" numberOfLines={2} color={soldOut ? t.c.textFaint : t.c.text}>{dish.name}</T>
        {subtitle ? <T v="small" dim numberOfLines={1}>{subtitle}</T> : null}
        <T w="semibold">₹{dish.price}</T>
        <T v="small" faint numberOfLines={2}>{dish.description}</T>
      </View>
      <View style={{ alignItems: 'center', width: 116 }}>
        <View style={[styles.art, { backgroundColor: t.c.card, opacity: soldOut ? 0.35 : 1 }]}>
          <DishArt kind={dish.art} size={88} />
        </View>
        <View style={{ marginTop: -18 }}>
          {soldOut ? (
            <View style={[styles.add, { backgroundColor: t.c.cardAlt, borderColor: t.c.border }]}>
              <T v="small" w="bold" dim>Sold out</T>
            </View>
          ) : (
            <AddButton dish={dish} disabled={!orderable} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  art: { width: 112, height: 104, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 40, minWidth: 96, justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12 },
});
