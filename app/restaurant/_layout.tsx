import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { NewOrderAlert } from '@/components/NewOrderAlert';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store/useStore';
import { ThemeProvider, darkTheme } from '@/theme';

export default function RestaurantLayout() {
  const viewId = useStore((s) => s.restaurantViewId);
  const fresh = useStore((s) => s.orders.filter((o) => o.restaurantId === viewId && o.status === 'PLACED').length);
  return (
    <ThemeProvider theme={darkTheme}>
      <View style={{ flex: 1, backgroundColor: darkTheme.c.bg }}>
        <Tabs
          screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: darkTheme.c.bg } }}
          tabBar={(p) => (
            <TabBar
              {...p}
              items={{
                index: { icon: 'receipt', label: 'Orders', badge: fresh },
                menu: { icon: 'store', label: 'Menu & stock' },
                sales: { icon: 'chart', label: 'Sales' },
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="menu" />
          <Tabs.Screen name="sales" />
        </Tabs>
        <NewOrderAlert />
      </View>
    </ThemeProvider>
  );
}
