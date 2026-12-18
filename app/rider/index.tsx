import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Button, IconButton, tapFeedback } from '@/components/Button';
import { CityMap, riderPhaseFor } from '@/components/CityMap';
import { CodeInput } from '@/components/CodeInput';
import { Icon } from '@/components/Icon';
import { RiderHeader } from '@/components/RiderHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Badge, Card, Divider, Gap, Row, Toggle } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { isActive, type Order } from '@/logic/orders';
import { useCatalog } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

export default function RiderHome() {
  const t = useTheme();
  const me = useStore((s) => s.currentRiderId);
  const online = useStore((s) => !!s.ridersOnline[s.currentRiderId]);
  const setOnline = useStore((s) => s.setRiderOnline);
  const orders = useStore((s) => s.orders);
  const [justDelivered, setJustDelivered] = useState<Order | null>(null);

  const mine = orders.filter((o) => o.riderId === me && isActive(o));
  const active = mine.find((o) => o.riderStatus === 'ASSIGNED');
  const offers = mine.filter((o) => o.riderStatus === 'OFFERED');

  return (
    <Screen keyboard header={<RiderHeader kicker="Rider" />}>
      <Card style={[styles.online, { backgroundColor: online ? t.c.mint : t.c.card, borderColor: online ? t.c.mint : t.c.border }]}>
        <View style={[styles.onlineIcon, { backgroundColor: online ? t.c.onAccent : t.c.cardAlt }]}>
          <Icon name="power" size={22} color={online ? t.c.mint : t.c.textDim} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="h3" w="extrabold" color={online ? t.c.onAccent : t.c.text}>{online ? "You're online" : "You're offline"}</T>
          <T v="small" color={online ? t.c.onAccent : t.c.textDim}>{online ? 'New delivery offers will appear here' : 'Go online to receive orders'}</T>
        </View>
        <Toggle value={online} onChange={(v) => setOnline(me, v)} label="Online" tone="pink" />
      </Card>

      {justDelivered ? (
        <Card style={{ marginTop: 14, backgroundColor: t.c.mintSoft, borderColor: t.c.mint, alignItems: 'center', gap: 6 }}>
          <View style={[styles.doneIcon, { backgroundColor: t.c.mint }]}>
            <Icon name="check" size={30} color={t.c.onAccent} strokeWidth={3} />
          </View>
          <T v="h2" w="extrabold">Delivered!</T>
          <T dim center>{justDelivered.number} to {justDelivered.addressLabel}. You earned ₹{justDelivered.riderPay}{justDelivered.cashToCollect ? ` and collected ₹${justDelivered.cashToCollect} cash` : ''}.</T>
          <Gap h={4} />
          <Button label="Done" variant="secondary" onPress={() => setJustDelivered(null)} />
        </Card>
      ) : null}

      {active ? (
        <ActiveDelivery order={active} onDelivered={setJustDelivered} />
      ) : offers.length > 0 ? (
        offers.map((o) => <Offer key={o.id} order={o} />)
      ) : online && !justDelivered ? (
        <Waiting />
      ) : !online ? (
        <View style={{ alignItems: 'center', paddingVertical: 40, gap: 8 }}>
          <Icon name="power" size={40} color={t.c.textFaint} />
          <T dim center>Offline. Turn on the switch above to start getting deliveries.</T>
        </View>
      ) : null}
      {active && offers.length > 0 ? (
        <T v="small" dim center style={{ marginTop: 12 }}>{offers.length} more offer{offers.length > 1 ? 's' : ''} waiting. Finish this delivery first.</T>
      ) : null}
    </Screen>
  );
}

function Waiting() {
  const t = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(p);
  }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - p.value), transform: [{ scale: 0.6 + p.value * 1.6 }] }));
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, gap: 16 }}>
      <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: t.c.mint }, ring]} />
        <View style={[styles.doneIcon, { backgroundColor: t.c.text, width: 72, height: 72, borderRadius: 36 }]}>
          <Icon name="bike" size={34} color={t.c.mint} />
        </View>
      </View>
      <T v="h3" w="bold">Looking for orders near you…</T>
      <T dim center>Place an order as a Customer, then accept it as the Restaurant.</T>
    </View>
  );
}

function Offer({ order }: { order: Order }) {
  const t = useTheme();
  const accept = useStore((s) => s.riderAcceptOffer);
  const decline = useStore((s) => s.riderDeclineOffer);
  const showToast = useStore((s) => s.showToast);
  const cat = useCatalog();
  const restaurant = cat.restaurants.find((r) => r.id === order.restaurantId);
  const p = useSharedValue(0);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    p.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    return () => cancelAnimation(p);
  }, [p]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.4 + p.value * 0.6 }));
  return (
    <Card style={{ marginTop: 14, gap: 10, borderColor: t.c.pink, borderWidth: 2 }}>
      <Row gap={8}>
        <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.c.pink }, glow]} />
        <T w="extrabold" color="#B0186A">NEW DELIVERY REQUEST</T>
      </Row>
      <Row between>
        <View>
          <T v="small" dim>You earn</T>
          <T v="display" w="extrabold">₹{order.riderPay}</T>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Badge tone="neutral" icon="map" label={`${order.distanceKm.toFixed(1)} km trip`} />
          {order.cashToCollect ? <Badge tone="warn" icon="cash" label={`Collect ₹${order.cashToCollect}`} /> : <Badge tone="mint" label="Prepaid" />}
        </View>
      </Row>
      <Divider />
      <Stop icon="store" title={order.restaurantName} sub={restaurant?.area ?? ''} color={t.c.pink} />
      <View style={{ width: 2, height: 14, backgroundColor: t.c.border, marginLeft: 15 }} />
      <Stop icon="home" title={order.addressLabel} sub={order.addressLine} color={t.c.mint} />
      <Row gap={10} style={{ marginTop: 6 }}>
        <Button label="Decline" variant="ghost" style={{ flex: 1 }} onPress={() => toastIfError(decline(order.id)) && showToast('Offer declined')} />
        <Button label="Accept" style={{ flex: 2 }} onPress={() => toastIfError(accept(order.id)) && showToast('Accepted. Head to the restaurant.', 'success')} />
      </Row>
    </Card>
  );
}

function Stop({ icon, title, sub, color }: { icon: 'store' | 'home'; title: string; sub: string; color: string }) {
  const t = useTheme();
  return (
    <Row gap={12}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={16} color={t.c.onAccent} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="bold" numberOfLines={1}>{title}</T>
        <T v="small" dim numberOfLines={1}>{sub}</T>
      </View>
    </Row>
  );
}

function ActiveDelivery({ order, onDelivered }: { order: Order; onDelivered: (o: Order) => void }) {
  const t = useTheme();
  useNow(1000);
  const cat = useCatalog();
  const pickUp = useStore((s) => s.riderPickUp);
  const deliver = useStore((s) => s.riderDeliver);
  const showToast = useStore((s) => s.showToast);
  const [code, setCode] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [cashTaken, setCashTaken] = useState(false);
  const restaurant = cat.restaurants.find((r) => r.id === order.restaurantId);
  const address = cat.addresses.find((a) => a.id === order.addressId);
  const { phase, startedAt } = riderPhaseFor(order);
  const needsCash = order.cashToCollect > 0;
  const readyBy = order.acceptedAt && order.prepMinutes ? order.acceptedAt + order.prepMinutes * 60_000 : null;
  const minsLeft = readyBy ? Math.max(0, Math.ceil((readyBy - Date.now()) / 60_000)) : null;

  const complete = () => {
    const r = deliver(order.id, code);
    if (!r.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setErrorKey((k) => k + 1);
      setCode('');
      showToast(r.error, 'error');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    onDelivered(order);
  };

  return (
    <View style={{ marginTop: 14, gap: 12 }}>
      {restaurant && address ? <CityMap from={restaurant.location} to={address.location} phase={phase} phaseStartedAt={startedAt} height={200} /> : null}

      {order.status !== 'PICKED_UP' ? (
        <Card style={{ gap: 10 }}>
          <T v="tiny" w="bold" dim style={{ letterSpacing: 1 }}>STEP 1 OF 2 · PICKUP</T>
          <Stop icon="store" title={order.restaurantName} sub={restaurant?.area ?? ''} color={t.c.pink} />
          <Row between>
            <T v="small" dim>{order.number} · {order.items.reduce((n, i) => n + i.qty, 0)} items</T>
            {order.status === 'READY' ? <Badge tone="mint" label="Food is ready" /> : <Badge tone="warn" icon="clock" label={order.status === 'PLACED' ? 'Awaiting restaurant' : minsLeft ? `Ready in ${minsLeft} min` : 'Almost ready'} />}
          </Row>
          {order.items.map((i) => <T key={i.dishId} v="small">• {i.qty} × {i.name}</T>)}
          <Button
            label={order.status === 'READY' ? 'Confirm pickup' : 'Waiting for food…'}
            icon={order.status === 'READY' ? 'package' : 'clock'}
            disabled={order.status !== 'READY'}
            onPress={() => toastIfError(pickUp(order.id)) && showToast('Picked up. Drive safe!', 'success')}
          />
        </Card>
      ) : (
        <Card style={{ gap: 12 }}>
          <T v="tiny" w="bold" dim style={{ letterSpacing: 1 }}>STEP 2 OF 2 · DROP</T>
          <Row gap={8}>
            <View style={{ flex: 1 }}>
              <Stop icon="home" title={order.addressLabel} sub={order.addressLine} color={t.c.mint} />
            </View>
            <IconButton name="phone" label="Call customer" bg={t.c.cardAlt} onPress={() => showToast('Calls are turned off in this demo')} />
          </Row>
          {needsCash ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: cashTaken }}
              onPress={() => {
                tapFeedback();
                setCashTaken((x) => !x);
              }}
              style={[styles.cash, { backgroundColor: t.c.warnSoft, borderColor: cashTaken ? t.c.text : t.c.warn }]}
            >
              <Icon name="cash" size={24} color={t.c.warn} />
              <View style={{ flex: 1 }}>
                <T v="small" w="bold" color={t.c.warn}>CASH TO COLLECT</T>
                <T v="h2" w="extrabold">₹{order.cashToCollect}</T>
              </View>
              <View style={[styles.check, { backgroundColor: cashTaken ? t.c.text : 'transparent', borderColor: t.c.text }]}>
                {cashTaken ? <Icon name="check" size={18} color={t.c.mint} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          ) : (
            <Badge tone="mint" label="Prepaid. No cash to collect." />
          )}
          <Divider />
          <T w="bold" center>Enter the 4-digit code from the customer's app</T>
          <CodeInput value={code} onChange={setCode} errorKey={errorKey} label="Delivery code" />
          <Button
            label={needsCash && !cashTaken ? 'Collect cash first' : 'Complete delivery'}
            icon="check"
            disabled={code.length !== 4 || (needsCash && !cashTaken)}
            onPress={complete}
          />
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  online: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1 },
  onlineIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  doneIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  cash: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 2, minHeight: TOUCH + 16 },
  check: { width: 30, height: 30, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
