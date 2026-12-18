import React from 'react';
import { confirm } from '@/lib/confirm';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { ROLE_META, goRole } from '@/navigation';
import { runAutoplay, stopAutoplay } from '@/store/autoplay';
import { useStore, type Role } from '@/store/useStore';
import { ThemeProvider, darkTheme, TOUCH } from '@/theme';
import { Button, tapFeedback } from './Button';
import { Icon, type IconName } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';

const ROLE_ICON: Record<Role, IconName> = { customer: 'bag', restaurant: 'store', rider: 'bike', admin: 'grid' };
const c = darkTheme.c;

/** Small "Demo" tab on the right edge, the role switcher sheet and the auto-play caption. */
export function DemoSwitcher() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const open = useStore((s) => s.switcherOpen);
  const setOpen = useStore((s) => s.setSwitcherOpen);
  const role = useStore((s) => s.role);
  const autoplay = useStore((s) => s.autoplay);
  const counts = useStore(useShallow((s) => {
    const active = s.orders.filter((o) => !['DELIVERED', 'REJECTED', 'CANCELLED'].includes(o.status));
    return {
      customer: active.length,
      restaurant: active.filter((o) => o.status === 'PLACED').length,
      rider: active.filter((o) => o.riderId === s.currentRiderId && o.riderStatus !== 'UNASSIGNED').length,
      admin: active.filter((o) => o.riderStatus === 'UNASSIGNED' && o.status !== 'PLACED').length,
    };
  }));

  if (pathname === '/') return null;

  const confirmReset = () => {
    confirm('Reset demo?', 'Clears all orders, carts and settings, and signs out.', 'Reset', () => {
      stopAutoplay();
      useStore.getState().resetDemo();
      router.replace('/');
      setTimeout(() => useStore.getState().showToast('Demo reset', 'success'), 300);
    });
  };

  return (
    <ThemeProvider theme={darkTheme}>
      {autoplay.running ? (
        <Animated.View entering={FadeInDown} exiting={FadeOutUp} style={[styles.caption, { bottom: insets.bottom + 84 }]} pointerEvents="box-none">
          <View style={styles.captionInner}>
            <View style={styles.liveDot} />
            <T v="small" w="bold" color={c.onAccent} style={{ flex: 1 }} numberOfLines={2}>
              {autoplay.caption ?? 'Auto-play'}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel="Stop auto-play" onPress={stopAutoplay} style={styles.stop} hitSlop={4}>
              <Icon name="stop" size={14} color={c.mint} />
              <T v="tiny" w="bold" color={c.mint}>STOP</T>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open demo controls"
        onPress={() => {
          tapFeedback();
          setOpen(true);
        }}
        hitSlop={{ right: 30, top: 4, bottom: 4 }}
        style={({ pressed }) => [styles.tab, { bottom: insets.bottom + 150, opacity: pressed ? 0.8 : 0.92 }]}
      >
        <T w="extrabold" color={c.onAccent} style={styles.tabText}>DEMO</T>
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Demo controls">
        <T v="small" dim style={{ marginBottom: 12 }}>
          All roles share one live store. Switch to see an action appear everywhere.
        </T>
        {(Object.keys(ROLE_META) as Role[]).map((r) => {
          const active = r === role;
          const n = counts[r];
          return (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                tapFeedback();
                goRole(r);
              }}
              style={({ pressed }) => [styles.role, { borderColor: active ? c.mint : c.border, backgroundColor: active ? c.mintSoft : c.card, opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={[styles.roleIcon, { backgroundColor: active ? c.mint : c.cardAlt }]}>
                <Icon name={ROLE_ICON[r]} size={22} color={active ? c.onAccent : c.text} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="bold">{ROLE_META[r].label}{r === 'rider' ? ' (light theme)' : ''}</T>
                <T v="small" dim numberOfLines={1}>{ROLE_META[r].blurb}</T>
              </View>
              {n > 0 ? (
                <View style={styles.count}>
                  <T v="tiny" w="bold" color={c.onAccent}>{n}</T>
                </View>
              ) : null}
              <Icon name="chevron-right" size={18} color={c.textFaint} />
            </Pressable>
          );
        })}
        <View style={{ height: 8 }} />
        {autoplay.running ? (
          <Button label="Stop auto-play" variant="secondary" icon="stop" onPress={stopAutoplay} />
        ) : (
          <Button label="Auto-play order" variant="mint" icon="play" onPress={() => void runAutoplay()} accessibilityHint="Runs one order through all four roles" />
        )}
        <View style={{ height: 10 }} />
        <Button label="Reset demo" variant="danger" icon="refresh" onPress={confirmReset} />
        <View style={{ height: 8 }} />
      </Sheet>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  tab: {
    position: 'absolute', left: 0, width: 18, height: 64, borderTopRightRadius: 10, borderBottomRightRadius: 10,
    backgroundColor: c.pink, alignItems: 'center', justifyContent: 'center', zIndex: 900, elevation: 12,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 2, height: 2 },
  },
  tabText: { transform: [{ rotate: '90deg' }], width: 56, textAlign: 'center', letterSpacing: 1.5, fontSize: 9, lineHeight: 12 },
  role: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, marginBottom: 10, minHeight: 64 },
  roleIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: c.pink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  caption: { position: 'absolute', left: 12, right: 12, zIndex: 950, elevation: 14 },
  captionInner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.mint, borderRadius: 16, paddingLeft: 14, paddingRight: 6, minHeight: TOUCH + 4 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.onAccent },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.onAccent, borderRadius: 12, paddingHorizontal: 12, minHeight: 40 },
});
