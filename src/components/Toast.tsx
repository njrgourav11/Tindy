import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/store/useStore';
import { darkTheme } from '@/theme';
import { Icon } from './Icon';
import { T } from './Text';

/** Global toast, driven by store.showToast(). */
export function Toast() {
  const toast = useStore((s) => s.toast);
  const hide = useStore((s) => s.hideToast);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(hide, toast.tone === 'error' ? 3600 : 2600);
    return () => clearTimeout(id);
  }, [toast, hide]);
  if (!toast) return null;
  const c = darkTheme.c;
  const bg = toast.tone === 'success' ? c.mint : toast.tone === 'error' ? '#FF8A8A' : '#F2F2F2';
  return (
    <Animated.View key={toast.id} entering={FadeInUp.duration(200)} exiting={FadeOutUp.duration(160)} style={[styles.wrap, { top: insets.top + 8 }]} pointerEvents="box-none">
      <Pressable onPress={hide} accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: bg }]}>
        <Icon name={toast.tone === 'success' ? 'check' : toast.tone === 'error' ? 'alert' : 'info'} size={18} color={c.onAccent} />
        <T v="small" w="semibold" color={c.onAccent} style={{ flex: 1 }}>{toast.text}</T>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 1000, elevation: 20 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 14, minHeight: 48, paddingVertical: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
});
