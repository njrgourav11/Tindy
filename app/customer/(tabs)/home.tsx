import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { APP } from '@/config';
import { tapFeedback, IconButton } from '@/components/Button';
import { DishArt } from '@/components/DishArt';
import { Icon } from '@/components/Icon';
import { CartBar } from '@/components/CartBar';
import { RestaurantCard } from '@/components/RestaurantCard';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, EmptyState, Gap, Row, SectionTitle, Toggle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { PAUSE_THRESHOLD_KM } from '@/logic/pricing';
import { useAddress, useCart, useCatalog, useRestaurantViews, useUnreadNotices } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

export default function Home() {
  const t = useTheme();
  const cat = useCatalog();
  const address = useAddress();
  const views = useRestaurantViews();
  const cart = useCart();
  const vegOnly = useStore((s) => s.vegOnly);
  const setVegOnly = useStore((s) => s.setVegOnly);
  const settings = useStore((s) => s.settings);
  const name = useStore((s) => s.session.name);
  const activeOrder = useStore((s) => s.orders.find((o) => !['DELIVERED', 'REJECTED', 'CANCELLED'].includes(o.status)));
  const [category, setCategory] = useState<string | null>(null);
  const unread = useUnreadNotices();

  const list = useMemo(() => {
    const vegIds = new Set(cat.dishes.filter((d) => d.veg).map((d) => d.restaurantId));
    return views
      .filter((v) => (category ? v.restaurant.categories.includes(category) : true))
      .filter((v) => (vegOnly ? vegIds.has(v.restaurant.id) : true))
      .sort((a, b) => Number(b.orderable) - Number(a.orderable) || a.distanceKm - b.distanceKm);
  }, [views, category, vegOnly, cat.dishes]);

  const openCount = list.filter((v) => v.orderable).length;

  return (
    <Screen padded={false} contentStyle={{ paddingBottom: cart.count > 0 ? 96 : 32 }}
      footer={cart.count > 0 && cart.view ? <CartBar count={cart.count} total={cart.subtotal} name={cart.view.restaurant.name} /> : undefined}
    >
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delivering to ${address?.label}. Change address`}
          onPress={() => {
            tapFeedback();
            router.push('/customer/address');
          }}
          style={{ flex: 1, minHeight: TOUCH, justifyContent: 'center' }}
        >
          <Row gap={6}>
            <Icon name="pin" size={18} color={t.c.pink} />
            <T v="h3" w="extrabold">{address?.label ?? 'Choose address'}</T>
            <Icon name="chevron-down" size={18} color={t.c.text} />
          </Row>
          <T v="small" dim numberOfLines={1} style={{ marginLeft: 24 }}>{address?.line}</T>
        </Pressable>
        <IconButton name="bell" label={unread ? `Notifications, ${unread} new` : 'Notifications'} badge={unread} onPress={() => router.push('/customer/notifications')} />
        <IconButton name="user" label="Account" onPress={() => router.push('/customer/account')} />
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        <T v="h1" w="extrabold" style={{ marginTop: 8 }}>Hi {name},</T>
        <T v="h1" w="extrabold" color={t.c.pink}>{APP.tagline}</T>
        <Gap h={16} />
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search for dishes or restaurants"
          onPress={() => {
            tapFeedback();
            router.push('/customer/search');
          }}
          style={[styles.search, { backgroundColor: t.c.card, borderColor: t.c.border }]}
        >
          <Icon name="search" size={20} color={t.c.textDim} />
          <T dim>Search biryani, chhena poda, momos…</T>
        </Pressable>
        <Row between style={{ marginTop: 8 }}>
          <Row gap={8}>
            <VegMark veg size={16} />
            <T w="semibold">Veg only</T>
          </Row>
          <Toggle value={vegOnly} onChange={setVegOnly} label="Veg only" />
        </Row>
      </View>

      {activeOrder ? (
        <View style={{ paddingHorizontal: 16, marginTop: 4 }}>
          <Card accent="mint" onPress={() => router.push(`/customer/track/${activeOrder.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.liveIcon, { backgroundColor: t.c.mint }]}>
              <Icon name="bike" size={22} color={t.c.onAccent} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="bold">Track your order</T>
              <T v="small" dim numberOfLines={1}>{activeOrder.restaurantName} · {activeOrder.number}</T>
            </View>
            <Icon name="chevron-right" size={20} color={t.c.mint} />
          </Card>
        </View>
      ) : null}

      <SectionPad><SectionTitle title="Offers for you" /></SectionPad>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        <Offer bg={t.c.mint} kicker="TINDY50" title="₹50 off" body="On orders of ₹299 or more" art="biryani" />
        <Offer bg={t.c.pink} kicker="FREEDEL" title="Free delivery" body="On orders of ₹499 or more" art="pizza" />
        <Offer bg={t.c.card} kicker="CASH OK" title="Pay on delivery" body={`Cash for distances up to ${settings.cashMaxKm} km`} art="thali" dark />
      </ScrollView>

      {settings.pauseBeyond6Km ? (
        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <Card style={{ backgroundColor: t.c.warnSoft, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="alert" size={18} color={t.c.warn} />
            <T v="small" color={t.c.warn} style={{ flex: 1 }}>High demand: orders beyond {PAUSE_THRESHOLD_KM} km are paused for now.</T>
          </Card>
        </View>
      ) : null}

      <SectionPad><SectionTitle title="What's on your mind?" /></SectionPad>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}>
        {cat.categories.map((c) => {
          const active = category === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={c.label}
              onPress={() => {
                tapFeedback();
                setCategory(active ? null : c.id);
              }}
              style={styles.cat}
            >
              <View style={[styles.catCircle, { backgroundColor: t.c.card, borderColor: active ? t.c.mint : 'transparent' }]}>
                <DishArt kind={c.art} size={58} />
              </View>
              <T v="small" w={active ? 'bold' : 'medium'} color={active ? t.c.mint : t.c.text} numberOfLines={1}>{c.label}</T>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: 16 }}>
        <SectionTitle
          title={category ? `${cat.categories.find((c) => c.id === category)?.label ?? ''} near you` : `${openCount} restaurants delivering`}
          action={category ? 'Clear' : undefined}
          onAction={() => setCategory(null)}
        />
        {list.length === 0 ? (
          <EmptyState icon="search" title="Nothing here yet" body="Try another category or turn off Veg only." />
        ) : (
          list.map((v) => (
            <RestaurantCard key={v.restaurant.id} view={v} onPress={() => router.push(`/customer/restaurant/${v.restaurant.id}`)} />
          ))
        )}
        <T v="small" faint center style={{ marginTop: 8 }}>Delivering across {APP.city}. Up to {Math.min(settings.maxRadiusKm, 15)} km.</T>
      </View>
    </Screen>
  );
}

function SectionPad({ children }: { children: React.ReactNode }) {
  return <View style={{ paddingHorizontal: 16, marginTop: 12 }}>{children}</View>;
}

function Offer({ bg, kicker, title, body, art, dark }: { bg: string; kicker: string; title: string; body: string; art: 'biryani' | 'pizza' | 'thali'; dark?: boolean }) {
  const t = useTheme();
  const fg = dark ? t.c.text : t.c.onAccent;
  return (
    <View style={[styles.offer, { backgroundColor: bg, borderColor: t.c.border, borderWidth: dark ? 1 : 0 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="tiny" w="extrabold" color={fg} style={{ letterSpacing: 1.2, opacity: 0.75 }}>{kicker}</T>
        <T v="h2" w="extrabold" color={fg}>{title}</T>
        <T v="small" w="medium" color={fg} style={{ opacity: 0.8 }}>{body}</T>
      </View>
      <DishArt kind={art} size={76} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  liveIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  offer: { width: 264, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cat: { width: 86, alignItems: 'center', gap: 6, paddingVertical: 4 },
  catCircle: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
