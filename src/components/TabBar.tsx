import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOUCH, useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

export interface TabItem { icon: IconName; label: string; badge?: number }

/** Custom bottom tab bar shared by every role. */
export function TabBar({ state, navigateToTab, items }: BottomTabBarProps & { items: Record<string, TabItem> }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: t.c.card, borderTopColor: t.c.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const item = items[route.name];
        if (!item) return null;
        const focused = state.index === i;
        const color = focused ? (t.mode === 'dark' ? t.c.mint : t.c.text) : t.c.textFaint;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: focused }}
            onPress={() => {
              tapFeedback();
              if (!focused) navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View>
              <View style={[styles.pill, focused && { backgroundColor: t.mode === 'dark' ? t.c.mintSoft : t.c.mint }]}>
                <Icon name={item.icon} size={22} color={focused && t.mode === 'light' ? t.c.onAccent : color} />
              </View>
              {item.badge ? (
                <View style={[styles.badge, { backgroundColor: t.c.pink }]}>
                  <T v="tiny" w="bold" color={t.c.onAccent}>{item.badge > 9 ? '9+' : item.badge}</T>
                </View>
              ) : null}
            </View>
            <T v="tiny" w={focused ? 'bold' : 'medium'} color={color} numberOfLines={1}>{item.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: TOUCH + 6, gap: 2 },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: 6, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
