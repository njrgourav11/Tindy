import React, { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { APP } from '@/config';
import { LogoMark } from '@/components/Logo';
import { T } from '@/components/Text';
import { roleHome } from '@/navigation';
import { useStore } from '@/store/useStore';
import { darkTheme } from '@/theme';

let splashShown = false;

/** Splash: brand intro, then into whichever role is active. */
export default function Splash() {
  const scale = useSharedValue(0.6);
  const rotate = useSharedValue(-25);
  const ring = useSharedValue(0);

  useEffect(() => {
    const go = () => router.replace(roleHome(useStore.getState().role));
    if (splashShown) {
      const id = setTimeout(go, 0);
      return () => clearTimeout(id);
    }
    splashShown = true;
    scale.value = withSpring(1, { damping: 9, stiffness: 120 });
    rotate.value = withSpring(0, { damping: 10 });
    ring.value = withDelay(250, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    const id = setTimeout(go, 1900);
    return () => clearTimeout(id);
  }, [scale, rotate, ring]);

  const mark = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: 1 - ring.value, transform: [{ scale: 1 + ring.value * 1.6 }] }));
  const c = darkTheme.c;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <StatusBar style="light" />
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: c.mint }, ringStyle]} />
        <Animated.View style={mark}>
          <LogoMark size={120} />
        </Animated.View>
      </View>
      <Animated.View entering={FadeIn.delay(350).duration(500)} style={{ alignItems: 'center', marginTop: 28 }}>
        <T v="display" w="extrabold">{APP.name}</T>
        <T v="h3" w="semibold" color={c.mint} style={{ marginTop: 4 }}>{APP.tagline}</T>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(800).duration(500)} style={{ position: 'absolute', bottom: 56 }}>
        <T v="small" faint>Delivering in {APP.city}, {APP.state}</T>
      </Animated.View>
    </View>
  );
}
