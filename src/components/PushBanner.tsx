import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { APP } from '@/config';
import { useStore, type CustomerNotice } from '@/store/useStore';
import { darkTheme } from '@/theme';
import { LogoMark } from './Logo';
import { T } from './Text';

/**
 * Push-style alert for the customer's order updates. In the real app these
 * arrive as phone notifications; here they drop in from the top while the
 * customer app is open, and every one is kept on the Notifications screen.
 */
export function PushBanner() {
  const insets = useSafeAreaInsets();
  const role = useStore((s) => s.role);
  const latest = useStore((s) => s.notifications.find((n) => !n.read));
  const markRead = useStore((s) => s.markNoticesRead);
  const shown = useRef(new Set<string>());
  const [notice, setNotice] = useState<CustomerNotice | null>(null);

  useEffect(() => {
    if (role !== 'customer' || !latest || shown.current.has(latest.id)) return;
    shown.current.add(latest.id);
    setNotice(latest);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, [role, latest]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    if (role !== 'customer') setNotice(null);
  }, [role]);

  if (!notice) return null;
  const c = darkTheme.c;
  return (
    <Animated.View
      key={notice.id}
      entering={SlideInUp.duration(260)}
      exiting={SlideOutUp.duration(200)}
      style={[styles.wrap, { top: insets.top + 6 }]}
      pointerEvents="box-none"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${notice.title}. ${notice.body}. Open order`}
        onPress={() => {
          markRead([notice.id]);
          setNotice(null);
          router.push(`/customer/track/${notice.orderId}`);
        }}
        style={({ pressed }) => [styles.card, { backgroundColor: '#F4F4F4', opacity: pressed ? 0.9 : 1 }]}
      >
        <LogoMark size={36} />
        <View style={{ flex: 1 }}>
          <View style={styles.head}>
            <T v="tiny" w="bold" color="#555">{APP.name.toUpperCase()}</T>
            <T v="tiny" color="#777">now</T>
          </View>
          <T w="bold" color={c.onAccent} numberOfLines={1}>{notice.title}</T>
          <T v="small" color="#333" numberOfLines={2}>{notice.body}</T>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 10, right: 10, zIndex: 1001, elevation: 21 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 12, minHeight: 64,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
  },
  head: { flexDirection: 'row', justifyContent: 'space-between' },
});
