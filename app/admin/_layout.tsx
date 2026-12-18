import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store/useStore';
import { ThemeProvider, darkTheme } from '@/theme';

export default function AdminLayout() {
  const needRider = useStore((s) => s.orders.filter((o) => (o.status === 'PREPARING' || o.status === 'READY') && o.riderStatus === 'UNASSIGNED').length);
  return (
    <ThemeProvider theme={darkTheme}>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: darkTheme.c.bg } }}
        tabBar={(p) => (
          <TabBar
            {...p}
            items={{
              index: { icon: 'receipt', label: 'Live', badge: needRider },
              overview: { icon: 'chart', label: 'Overview' },
              settings: { icon: 'sliders', label: 'Pricing' },
              outlets: { icon: 'store', label: 'Outlets' },
            }}
          />
        )}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="overview" />
        <Tabs.Screen name="settings" />
        <Tabs.Screen name="outlets" />
      </Tabs>
    </ThemeProvider>
  );
}
