import React from 'react';
import { StyleSheet, View } from 'react-native';
import { slabLabel } from '@/logic/pricing';
import type { RestaurantView } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';
import { DishArt } from './DishArt';
import { Icon } from './Icon';
import { T } from './Text';
import { VegMark } from './VegMark';
import { Badge, Card, Row } from './ui';

export function RatingPill({ rating }: { rating: number }) {
  const t = useTheme();
  return (
    <View style={[styles.rating, { backgroundColor: t.c.mint }]}>
      <Icon name="star" size={11} color={t.c.onAccent} />
      <T v="tiny" w="bold" color={t.c.onAccent}>{rating.toFixed(1)}</T>
    </View>
  );
}

export function RestaurantCard({ view, onPress }: { view: RestaurantView; onPress: () => void }) {
  const t = useTheme();
  const settings = useStore((s) => s.settings);
  const r = view.restaurant;
  const slab = view.check.ok ? view.check.slab : null;
  return (
    <Card onPress={onPress} style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
      <View style={[styles.hero, { backgroundColor: r.tint }]}>
        <View style={{ opacity: view.orderable ? 1 : 0.4 }}>
          <DishArt kind={r.art} size={112} />
        </View>
        <View style={styles.heroTopLeft}>
          {r.promoted ? <Badge label="Popular" tone="pink" /> : null}
          {r.pureVeg ? (
            <View style={[styles.veg, { backgroundColor: 'rgba(0,0,0,0.55)' }]}>
              <VegMark veg size={12} />
              <T v="tiny" w="bold" color="#FFFFFF">Pure veg</T>
            </View>
          ) : null}
        </View>
        {slab ? (
          <View style={[styles.eta, { backgroundColor: 'rgba(0,0,0,0.65)' }]}>
            <Icon name="clock" size={12} color="#FFFFFF" />
            <T v="tiny" w="bold" color="#FFFFFF">{slab.etaMin}–{slab.etaMax} min</T>
          </View>
        ) : null}
        {!view.orderable ? (
          <View style={[styles.closed, { backgroundColor: 'rgba(10,10,10,0.8)' }]}>
            <T v="small" w="bold" color="#FFFFFF" center>{view.statusText}</T>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 14, gap: 4 }}>
        <Row between>
          <T v="h3" w="bold" numberOfLines={1} style={{ flex: 1 }}>{r.name}</T>
          <RatingPill rating={r.rating} />
        </Row>
        <T v="small" dim numberOfLines={1}>{r.cuisine} · {r.area}</T>
        <Row gap={6} style={{ marginTop: 2, flexWrap: 'wrap' }}>
          <Icon name="pin" size={13} color={t.c.textFaint} />
          <T v="small" faint>{view.distanceKm.toFixed(1)} km</T>
          {slab ? (
            <>
              <T v="small" faint>·</T>
              <T v="small" w="semibold" color={t.c.mint}>₹{slab.fee} delivery</T>
              <T v="small" faint>· {slabLabel(settings, view.check.ok ? view.check.slabIndex : 0)}</T>
            </>
          ) : null}
        </Row>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { height: 132, alignItems: 'center', justifyContent: 'center' },
  heroTopLeft: { position: 'absolute', top: 10, left: 10, gap: 6 },
  veg: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  eta: { position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  closed: { position: 'absolute', left: 16, right: 16, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
});
