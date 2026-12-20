import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/Button';
import { CartBar } from '@/components/CartBar';
import { DishArt } from '@/components/DishArt';
import { DishRow } from '@/components/DishRow';
import { Icon } from '@/components/Icon';
import { RatingPill } from '@/components/RestaurantCard';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, EmptyState, Row, Toggle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { formatHours } from '@/logic/hours';
import { slabLabel } from '@/logic/pricing';
import { useCart, useMenu, useRestaurantView } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function RestaurantMenu() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const view = useRestaurantView(id);
  const menu = useMenu(id);
  const cart = useCart();
  const vegOnly = useStore((s) => s.vegOnly);
  const setVegOnly = useStore((s) => s.setVegOnly);
  const settings = useStore((s) => s.settings);

  const sections = useMemo(() => {
    const out: { title: string; dishes: typeof menu }[] = [];
    menu.filter((d) => (vegOnly ? d.veg : true)).forEach((d) => {
      const sec = out.find((s) => s.title === d.section);
      if (sec) sec.dishes.push(d);
      else out.push({ title: d.section, dishes: [d] });
    });
    return out;
  }, [menu, vegOnly]);

  if (!view) {
    return (
      <Screen>
        <EmptyState icon="store" title="Restaurant not found" action={<Button label="Back to home" onPress={() => router.replace('/customer/home')} />} />
      </Screen>
    );
  }
  const r = view.restaurant;
  const slab = view.check.ok ? view.check.slab : null;
  const showCart = cart.count > 0 && cart.view?.restaurant.id === r.id;

  return (
    <Screen
      padded={false}
      noTopInset
      footer={showCart ? <CartBar count={cart.count} total={cart.subtotal} name={r.name} /> : undefined}
    >
      <View style={[styles.hero, { backgroundColor: r.tint, paddingTop: insets.top + 8 }]}>
        <View style={styles.heroBar}>
          <IconButton name="back" label="Go back" bg="rgba(0,0,0,0.5)" color="#FFFFFF" onPress={() => (router.canGoBack() ? router.back() : router.replace('/customer/home'))} />
          <IconButton name="search" label="Search" bg="rgba(0,0,0,0.5)" color="#FFFFFF" onPress={() => router.push('/customer/search')} />
        </View>
        <DishArt kind={r.art} size={150} />
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        <Card style={{ marginTop: -28 }}>
          <Row between>
            <T v="h2" w="extrabold" style={{ flex: 1 }} numberOfLines={2}>{r.name}</T>
            <RatingPill rating={r.rating} />
          </Row>
          <T dim style={{ marginTop: 2 }}>{r.cuisine}</T>
          <T v="small" faint>{r.area} · {view.distanceKm.toFixed(1)} km · {r.ratingCount} ratings · ₹{r.priceForTwo} for two</T>
          <Row gap={8} style={{ marginTop: 6, flexWrap: 'wrap' }}>
            <Row gap={4}>
              <Icon name="clock" size={14} color={t.c.textDim} />
              <T v="small" dim>Open {formatHours(r.opensAt, r.closesAt)}</T>
            </Row>
            {r.pureVeg ? (
              <Row gap={4}>
                <VegMark veg size={12} />
                <T v="small" w="semibold" color={t.c.mint}>Pure veg</T>
              </Row>
            ) : null}
          </Row>
          <View style={[styles.infoRow, { borderTopColor: t.c.border }]}>
            <Info icon="clock" label={slab ? `${slab.etaMin}–${slab.etaMax} min` : '—'} />
            <Info icon="bike" label={slab ? `₹${slab.fee} delivery` : 'No delivery'} />
            <Info icon="bag" label={slab ? `Min ₹${slab.minOrder}` : '—'} />
          </View>
          {slab && view.check.ok ? (
            <T v="tiny" faint style={{ marginTop: 6 }}>Distance slab {slabLabel(settings, view.check.slabIndex)}. Fees update live from Admin.</T>
          ) : null}
        </Card>

        {!view.orderable ? (
          <Card style={{ backgroundColor: t.c.dangerSoft, marginTop: 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="alert" size={18} color={t.c.danger} />
            <T v="small" w="semibold" color={t.c.danger} style={{ flex: 1 }}>{view.statusText}. You can browse the menu, but ordering is off.</T>
          </Card>
        ) : null}

        <Row between style={{ marginTop: 12 }}>
          <Row gap={8}>
            <VegMark veg />
            <T w="semibold">Veg only</T>
          </Row>
          <Toggle value={vegOnly} onChange={setVegOnly} label="Veg only" />
        </Row>

        {sections.length === 0 ? <EmptyState icon="search" title="No veg dishes here" body="Turn off Veg only to see the full menu." /> : null}
        {sections.map((s) => (
          <View key={s.title} style={{ marginTop: 16 }}>
            <T v="h3" w="extrabold">{s.title} <T v="small" faint>({s.dishes.length})</T></T>
            {s.dishes.map((d) => <DishRow key={d.id} dish={d} orderable={view.orderable} />)}
          </View>
        ))}
      </View>
    </Screen>
  );
}

function Info({ icon, label }: { icon: 'clock' | 'bike' | 'bag'; label: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <Icon name={icon} size={18} color={t.c.mint} />
      <T v="small" w="semibold" center numberOfLines={1}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingBottom: 36 },
  heroBar: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: 12 },
  infoRow: { flexDirection: 'row', marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
