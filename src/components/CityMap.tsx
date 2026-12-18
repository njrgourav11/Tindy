/**
 * Stylised city map with an animated rider. Pure SVG + Reanimated, no map SDK.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { blockRoute, samplePolyline } from '@/logic/geo';
import type { Point } from '@/logic/types';
import { useTheme } from '@/theme';
import { Icon } from './Icon';

export type RiderPhase = 'none' | 'toRestaurant' | 'waiting' | 'toCustomer' | 'delivered';

/** Demo travel times. Short so the client demo keeps moving. */
export const DRIVE_TO_CUSTOMER_MS = 14000;
export const DRIVE_TO_RESTAURANT_MS = 9000;
/** The rider parks just short of the door until the code is entered. */
const PARK_AT = 0.94;
const SAMPLES = 48;
const MARKER = 36;

interface Props {
  from: Point; // restaurant
  to: Point; // customer
  phase: RiderPhase;
  phaseStartedAt: number | null;
  height?: number;
}

function riderStartFor(from: Point): Point {
  return { x: from.x - 1.4, y: from.y + 1.1 };
}

export function CityMap({ from, to, phase, phaseStartedAt, height = 220 }: Props) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const geo = useMemo(() => {
    const start = riderStartFor(from);
    const pts = [from, to, start];
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y));
    const pad = 34;
    const bw = Math.max(0.5, maxX - minX);
    const bh = Math.max(0.5, maxY - minY);
    const w = Math.max(1, width);
    const scale = Math.min((w - pad * 2) / bw, (height - pad * 2) / bh);
    const ox = (w - bw * scale) / 2;
    const oy = (height - bh * scale) / 2;
    // Screen y grows downward; map y grows north.
    const proj = (p: Point) => ({ x: ox + (p.x - minX) * scale, y: oy + (maxY - p.y) * scale });
    const custRoute = blockRoute(from, to).map(proj);
    const restRoute = blockRoute(start, from).map(proj);
    const toCust = samplePolyline(custRoute, SAMPLES);
    const toRest = samplePolyline(restRoute, SAMPLES);
    return { A: proj(from), B: proj(to), custRoute, restRoute, toCust, toRest };
  }, [from, to, width, height]);

  const progress = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  useEffect(() => {
    cancelAnimation(progress);
    const elapsed = phaseStartedAt ? Math.max(0, Date.now() - phaseStartedAt) : 0;
    if (phase === 'toCustomer' || phase === 'toRestaurant') {
      const total = phase === 'toCustomer' ? DRIVE_TO_CUSTOMER_MS : DRIVE_TO_RESTAURANT_MS;
      const end = phase === 'toCustomer' ? PARK_AT : 1;
      const startP = Math.min(end, (elapsed / total) * end);
      progress.value = startP;
      const remaining = Math.max(0, total - elapsed);
      if (remaining > 0) progress.value = withTiming(end, { duration: remaining, easing: Easing.linear });
    } else if (phase === 'delivered') {
      progress.value = withTiming(1, { duration: 500 });
    } else {
      progress.value = 0;
    }
  }, [phase, phaseStartedAt, progress]);

  const pts = phase === 'toRestaurant' ? geo.toRest : geo.toCust;
  const input = useMemo(() => pts.map((_, i) => i / Math.max(1, pts.length - 1)), [pts]);
  const xs = useMemo(() => pts.map((p) => p.x), [pts]);
  const ys = useMemo(() => pts.map((p) => p.y), [pts]);

  const markerStyle = useAnimatedStyle(() => {
    const x = xs.length > 1 ? interpolate(progress.value, input, xs) : (xs[0] ?? 0);
    const y = ys.length > 1 ? interpolate(progress.value, input, ys) : (ys[0] ?? 0);
    return { transform: [{ translateX: x - MARKER / 2 }, { translateY: y - MARKER / 2 }] };
  });
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 1.2 }],
  }));

  const m = t.c.map;
  const d = (route: { x: number; y: number }[]) => route.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const gridX = width > 0 ? Array.from({ length: Math.ceil(width / 46) + 1 }, (_, i) => i * 46 + 10) : [];
  const gridY = Array.from({ length: Math.ceil(height / 46) + 1 }, (_, i) => i * 46 + 18);
  const showRider = phase !== 'none' && width > 0;

  return (
    <View onLayout={onLayout} style={[styles.wrap, { height, backgroundColor: m.bg, borderColor: t.c.border }]} accessibilityLabel="Delivery route map" accessible>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {gridY.map((y) => <Rect key={`h${y}`} x={0} y={y} width={width} height={5} fill={m.road} />)}
          {gridX.map((x) => <Rect key={`v${x}`} x={x} y={0} width={5} height={height} fill={m.road} />)}
          <Path d={`M${-20} ${height * 0.78} C ${width * 0.3} ${height * 0.62}, ${width * 0.6} ${height * 1.02}, ${width + 20} ${height * 0.8}`} stroke={m.water} strokeWidth={18} fill="none" />
          <Rect x={width * 0.66} y={height * 0.08} width={60} height={40} rx={10} fill={m.park} />
          <Rect x={width * 0.08} y={height * 0.42} width={44} height={32} rx={8} fill={m.park} />
          {/* Route to customer */}
          <Path d={d(geo.custRoute)} stroke={m.route} strokeOpacity={0.35} strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Path d={d(geo.custRoute)} stroke={m.route} strokeWidth={3} strokeDasharray="2 8" fill="none" strokeLinecap="round" />
          {phase === 'toRestaurant' ? (
            <Path d={d(geo.restRoute)} stroke={t.c.pink} strokeWidth={3} strokeDasharray="2 8" fill="none" strokeLinecap="round" />
          ) : null}
          {/* Restaurant pin */}
          <G>
            <Circle cx={geo.A.x} cy={geo.A.y} r={15} fill={t.c.pink} />
            <Rect x={geo.A.x - 6} y={geo.A.y - 5} width={12} height={10} rx={2} fill={t.c.onAccent} />
            <Rect x={geo.A.x - 7} y={geo.A.y - 8} width={14} height={4} rx={1} fill={t.c.onAccent} />
          </G>
          {/* Customer pin */}
          <G>
            <Circle cx={geo.B.x} cy={geo.B.y} r={15} fill={t.c.mint} />
            <Path d={`M${geo.B.x - 6} ${geo.B.y + 1}L${geo.B.x} ${geo.B.y - 6}L${geo.B.x + 6} ${geo.B.y + 1}V${geo.B.y + 7}H${geo.B.x - 6}Z`} fill={t.c.onAccent} />
          </G>
        </Svg>
      ) : null}
      {showRider ? (
        <Animated.View style={[styles.marker, markerStyle]} pointerEvents="none">
          <Animated.View style={[styles.ring, { backgroundColor: t.c.mint }, ringStyle]} />
          <View style={[styles.riderDot, { backgroundColor: t.mode === 'dark' ? '#FFFFFF' : '#0A0A0A' }]}>
            <Icon name="bike" size={20} color={t.mode === 'dark' ? '#0A0A0A' : '#FFFFFF'} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Which map phase an order is in, and when that phase started. */
export function riderPhaseFor(o: {
  status: string; riderStatus: string; pickedUpAt: number | null; deliveredAt: number | null;
  timeline: { at: number; label: string }[];
}): { phase: RiderPhase; startedAt: number | null } {
  if (o.status === 'DELIVERED') return { phase: 'delivered', startedAt: o.deliveredAt };
  if (o.status === 'PICKED_UP') return { phase: 'toCustomer', startedAt: o.pickedUpAt };
  if (o.riderStatus === 'ASSIGNED') {
    const ev = [...o.timeline].reverse().find((e) => e.label.includes('on the way to the restaurant'));
    const at = ev?.at ?? null;
    if (at && Date.now() - at < DRIVE_TO_RESTAURANT_MS) return { phase: 'toRestaurant', startedAt: at };
    return { phase: 'waiting', startedAt: at };
  }
  return { phase: 'none', startedAt: null };
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 18, overflow: 'hidden', borderWidth: 1 },
  marker: { position: 'absolute', left: 0, top: 0, width: MARKER, height: MARKER, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: MARKER, height: MARKER, borderRadius: MARKER / 2 },
  riderDot: { width: MARKER - 4, height: MARKER - 4, borderRadius: (MARKER - 4) / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#98F5C8' },
});
