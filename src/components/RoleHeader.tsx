import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { T } from './Text';

export function RoleHeader({ kicker, title, right }: { kicker: string; title: string; right?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.c.bg }}>
      <View style={{ flex: 1, paddingLeft: 14 }}>
        <T v="tiny" w="bold" color={t.mode === 'dark' ? t.c.mint : '#0B6B41'} style={{ letterSpacing: 1 }}>{kicker.toUpperCase()}</T>
        <T v="h2" w="extrabold">{title}</T>
      </View>
      {right}
    </View>
  );
}
