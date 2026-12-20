import React from 'react';
import { Stack } from 'expo-router';
import { darkTheme } from '@/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function CustomerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: darkTheme.c.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" options={{ animation: 'fade' }} />
      <Stack.Screen name="otp" />
      <Stack.Screen name="address" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="address-edit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
