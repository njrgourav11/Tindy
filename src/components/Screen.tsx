import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { IconButton } from './Button';
import { T } from './Text';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  padded?: boolean;
  keyboard?: boolean;
  /** Skip the top safe-area inset (when a header already handles it). */
  noTopInset?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
}

/** Page wrapper: background, safe areas, optional scroll, sticky footer. */
export function Screen({ children, scroll = true, header, footer, padded = true, keyboard, noTopInset, contentStyle, scrollProps }: ScreenProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pad = padded ? t.space.lg : 0;
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{ padding: pad, paddingBottom: footer ? pad : pad + insets.bottom + 24 }, contentStyle]}
      {...scrollProps}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, padding: pad }, contentStyle]}>{children}</View>
  );
  const inner = (
    <>
      {header}
      <View style={{ flex: 1 }}>{body}</View>
      {footer ? (
        <View style={[styles.footer, { backgroundColor: t.c.bg, borderTopColor: t.c.border, paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View>
      ) : null}
    </>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.c.bg, paddingTop: noTopInset || header ? 0 : insets.top }}>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      {keyboard ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </View>
  );
}

/** Top bar with back button, title and an optional right slot. */
export function Header({ title, subtitle, back = true, right, onBack }: { title?: string; subtitle?: string; back?: boolean; right?: React.ReactNode; onBack?: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 6, backgroundColor: t.c.bg }]}>
      {back ? (
        <IconButton
          name="back"
          label="Go back"
          onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'))}
        />
      ) : null}
      <View style={{ flex: 1, paddingHorizontal: back ? 4 : 0 }}>
        {title ? <T v="h3" w="bold" numberOfLines={1}>{title}</T> : null}
        {subtitle ? <T v="small" dim numberOfLines={1}>{subtitle}</T> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
