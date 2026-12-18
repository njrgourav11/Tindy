import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { IconButton } from './Button';
import { T } from './Text';

/** Bottom sheet built on Modal (works in Expo Go, no native extras). */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" style={[StyleSheet.absoluteFill, { backgroundColor: t.c.overlay }]} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: t.c.bg, paddingBottom: insets.bottom + 16, borderColor: t.c.border }]}>
          <View style={[styles.grab, { backgroundColor: t.c.border }]} />
          <View style={styles.head}>
            <T v="h3" w="bold" style={{ flex: 1 }}>{title}</T>
            <IconButton name="x" label="Close" onPress={onClose} />
          </View>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', borderTopWidth: 1 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingVertical: 4 },
});
