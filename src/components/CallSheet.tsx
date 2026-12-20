import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { Icon } from './Icon';
import { T } from './Text';

/**
 * In-app masked call. The real app connects both people through a call
 * provider so neither sees the other's number. The demo shows the call
 * screen only and dials nothing.
 */
export function CallSheet({ visible, name, role, onClose }: { visible: boolean; name: string; role: string; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [seconds, setSeconds] = useState(-2);

  useEffect(() => {
    if (!visible) return;
    setSeconds(-2);
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [visible]);

  useEffect(() => {
    if (visible && seconds === 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  }, [visible, seconds]);

  const connected = seconds >= 0;
  const mm = String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, seconds) % 60).padStart(2, '0');
  const initials = name.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.wrap, { backgroundColor: t.c.bg, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 40 }]}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={[styles.avatar, { backgroundColor: t.c.mint }]}>
            <T v="h1" w="extrabold" color={t.c.onAccent}>{initials}</T>
          </View>
          <T v="h1" w="extrabold" center>{name}</T>
          <T dim center>{role}</T>
          <T v="h3" w="bold" color={connected ? t.c.mint : t.c.textDim} center accessibilityLiveRegion="polite">
            {connected ? `${mm}:${ss}` : 'Connecting…'}
          </T>
        </View>
        <View style={[styles.note, { backgroundColor: t.c.card }]}>
          <Icon name="lock" size={18} color={t.c.mint} />
          <T v="small" dim style={{ flex: 1 }}>
            Your number stays private. Calls go through a masked number. This demo dials nothing.
          </T>
        </View>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="End call"
            onPress={() => {
              tapFeedback();
              onClose();
            }}
            style={({ pressed }) => [styles.end, { backgroundColor: t.c.danger, opacity: pressed ? 0.8 : 1 }]}
          >
            <Icon name="phone-off" size={30} color="#FFFFFF" />
          </Pressable>
          <T v="small" dim>End call</T>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 24 },
  avatar: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  end: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: 14 },
});
