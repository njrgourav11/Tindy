import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store/useStore';
import { darkTheme } from '@/theme';

export default function CustomerTabs() {
  const active = useStore((s) => s.orders.filter((o) => !['DELIVERED', 'REJECTED', 'CANCELLED'].includes(o.status)).length);
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: darkTheme.c.bg } }}
      tabBar={(p) => (
        <TabBar
          {...p}
          items={{
            home: { icon: 'home', label: 'Home' },
            search: { icon: 'search', label: 'Search' },
            orders: { icon: 'receipt', label: 'Orders', badge: active },
            account: { icon: 'user', label: 'Account' },
          }}
        />
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
