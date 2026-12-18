import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store/useStore';
import { ThemeProvider, lightTheme } from '@/theme';

/** Rider role uses the light theme for outdoor readability. */
export default function RiderLayout() {
  const offers = useStore((s) => s.orders.filter((o) => o.riderId === s.currentRiderId && o.riderStatus === 'OFFERED').length);
  return (
    <ThemeProvider theme={lightTheme}>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: lightTheme.c.bg } }}
        tabBar={(p) => (
          <TabBar
            {...p}
            items={{
              index: { icon: 'bike', label: 'Deliveries', badge: offers },
              earnings: { icon: 'wallet', label: 'Earnings' },
            }}
          />
        )}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="earnings" />
      </Tabs>
    </ThemeProvider>
  );
}
