import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, router, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold,
} from '@expo-google-fonts/figtree';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MOCK_CATALOG } from '@/data/catalog';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { ThemeProvider, darkTheme } from '@/theme';
import { DemoSwitcher } from '@/components/DemoSwitcher';
import { PushBanner } from '@/components/PushBanner';
import { Toast } from '@/components/Toast';
import { Button } from '@/components/Button';
import { T } from '@/components/Text';
import { Icon } from '@/components/Icon';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold,
  });
  const catalog = useStore((s) => s.catalog);
  const hydrated = useStore((s) => s.hydrated);
  const [hydrationTimedOut, setHydrationTimedOut] = useState(false);

  useEffect(() => {
    api.getCatalog()
      .then((c) => useStore.getState().setCatalog(c))
      .catch(() => useStore.getState().setCatalog(MOCK_CATALOG));
    const id = setTimeout(() => setHydrationTimedOut(true), 2500);
    return () => clearTimeout(id);
  }, []);

  const ready = (fontsLoaded || !!fontError) && !!catalog && (hydrated || hydrationTimedOut);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider theme={darkTheme}>
        <View style={{ flex: 1, backgroundColor: darkTheme.c.bg }}>
          <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: darkTheme.c.bg } }} />
          <DemoSwitcher />
          <PushBanner />
          <Toast />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Last line of defence: a friendly screen instead of a crash. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const c = darkTheme.c;
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={darkTheme}>
        <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, justifyContent: 'center', gap: 16 }}>
          <Icon name="alert" size={40} color={c.pink} />
          <T v="h1" w="bold">Something went wrong</T>
          <T dim>The demo hit an unexpected problem. Your data is safe. Try again, or reset the demo to start fresh.</T>
          {__DEV__ ? <T v="small" faint>{error.message}</T> : null}
          <Button label="Try again" onPress={() => void retry()} />
          <Button
            label="Reset demo"
            variant="secondary"
            onPress={() => {
              useStore.getState().resetDemo();
              void retry();
              setTimeout(() => router.replace('/'), 50);
            }}
          />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
