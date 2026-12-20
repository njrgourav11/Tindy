import React, { useState } from 'react';
import { confirm } from '@/lib/confirm';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, IconButton } from '@/components/Button';
import { CallSheet } from '@/components/CallSheet';
import { CityMap, riderPhaseFor } from '@/components/CityMap';
import { Icon } from '@/components/Icon';
import { StatusSteps, timeOf } from '@/components/OrderBits';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Divider, EmptyState, Gap, Row, SectionTitle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { reorderToCart } from '@/hooks/useAddToCart';
import { useNow } from '@/hooks/useNow';
import { PAYMENT_LABEL, STATUS_LABEL, type Order } from '@/logic/orders';
import { riderById, useCatalog, useOrder } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

function headline(o: Order, now: number): { title: string; sub: string } {
  const eta = o.createdAt + o.bill.etaMax * 60_000;
  const mins = Math.max(1, Math.round((eta - now) / 60_000));
  switch (o.status) {
    case 'PLACED':
      return { title: 'Waiting for the restaurant', sub: `${o.restaurantName} will confirm in a moment` };
    case 'PREPARING':
      return { title: `Arriving in ${mins} min`, sub: `Your food is being prepared${o.prepMinutes ? ` · ready in ~${o.prepMinutes} min` : ''}` };
    case 'READY':
      return { title: `Arriving in ${mins} min`, sub: 'Food is packed and waiting for the rider' };
    case 'PICKED_UP':
      return { title: `Arriving in ${Math.min(mins, 12)} min`, sub: 'Your rider is on the way' };
    case 'DELIVERED':
      return { title: 'Delivered', sub: `Delivered at ${timeOf(o.deliveredAt)}. Enjoy your meal!` };
    case 'REJECTED':
      return { title: 'Order declined', sub: o.rejectReason ? `Restaurant said: ${o.rejectReason}` : 'The restaurant could not take this order' };
    case 'CANCELLED':
      return { title: 'Order cancelled', sub: 'You cancelled this order' };
  }
}

export default function Track() {
  const t = useTheme();
  const now = useNow(1000);
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const cat = useCatalog();
  const cancel = useStore((s) => s.cancel);
  const showToast = useStore((s) => s.showToast);
  const [calling, setCalling] = useState(false);

  if (!order) {
    return (
      <Screen header={<Header title="Order" />}>
        <EmptyState icon="receipt" title="Order not found" body="It may have been cleared by a demo reset." action={<Button label="Go home" onPress={() => router.replace('/customer/home')} />} />
      </Screen>
    );
  }

  const restaurant = cat.restaurants.find((r) => r.id === order.restaurantId);
  const rider = riderById(cat, order.riderId);
  const h = headline(order, now);
  const closed = order.status === 'REJECTED' || order.status === 'CANCELLED';
  const live = !closed && order.status !== 'DELIVERED';
  const { phase, startedAt } = riderPhaseFor(order);

  return (
    <Screen
      header={<Header title={`Order ${order.number}`} subtitle={order.restaurantName} onBack={() => (router.canGoBack() ? router.back() : router.replace('/customer/home'))} />}
      footer={
        order.status === 'DELIVERED' && !order.rating ? (
          <Button label="Rate your order" icon="star" onPress={() => router.push(`/customer/rate/${order.id}`)} />
        ) : !live ? (
          <Button label="Reorder" icon="repeat" variant="secondary" onPress={() => reorderToCart(order.id, () => router.push('/customer/cart'))} />
        ) : order.status === 'PLACED' ? (
          <Button
            label="Cancel order"
            variant="danger"
            onPress={() =>
              confirm('Cancel this order?', 'The restaurant has not accepted it yet, so you can cancel for free.', 'Cancel order', () => {
                if (toastIfError(cancel(order.id))) showToast(order.payment === 'CASH' ? 'Order cancelled.' : 'Order cancelled. Refund started (demo).', 'success');
              }, 'Keep order')
            }
          />
        ) : undefined
      }
    >
      <View style={[styles.hero, { backgroundColor: closed ? t.c.dangerSoft : order.status === 'DELIVERED' ? t.c.mint : t.c.card }]}>
        <T v="tiny" w="bold" color={order.status === 'DELIVERED' ? t.c.onAccent : closed ? t.c.danger : t.c.mint} style={{ letterSpacing: 1 }}>
          {STATUS_LABEL[order.status].toUpperCase()}
        </T>
        <T v="h1" w="extrabold" color={order.status === 'DELIVERED' ? t.c.onAccent : t.c.text}>{h.title}</T>
        <T v="small" color={order.status === 'DELIVERED' ? t.c.onAccent : t.c.textDim}>{h.sub}</T>
      </View>

      {live && restaurant ? (
        <>
          <Gap h={12} />
          <CityMap from={restaurant.location} to={order.addressLocation} phase={phase} phaseStartedAt={startedAt} height={210} />
          <Row gap={14} style={{ marginTop: 8, justifyContent: 'center' }}>
            <Legend color={t.c.pink} label={restaurant.name} />
            <Legend color={t.c.mint} label={order.addressLabel} />
          </Row>
        </>
      ) : null}

      {live ? (
        <Card style={{ backgroundColor: t.c.mint, marginTop: 14 }}>
          <Row between>
            <View style={{ flex: 1 }}>
              <T v="small" w="bold" color={t.c.onAccent}>Delivery code</T>
              <T v="tiny" w="medium" color={t.c.onAccent} style={{ opacity: 0.75 }}>Share only when the rider is at your door</T>
            </View>
            <T w="extrabold" color={t.c.onAccent} style={{ fontSize: 34, lineHeight: 40, letterSpacing: 6 }} accessibilityLabel={`Delivery code ${order.deliveryCode.split('').join(' ')}`}>
              {order.deliveryCode}
            </T>
          </Row>
        </Card>
      ) : null}

      {live ? (
        <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.avatar, { backgroundColor: rider && order.riderStatus === 'ASSIGNED' ? t.c.mint : t.c.cardAlt }]}>
            {rider && order.riderStatus === 'ASSIGNED' ? (
              <T w="extrabold" color={t.c.onAccent}>{rider.name.split(' ').map((p) => p[0]).join('')}</T>
            ) : (
              <Icon name="bike" size={22} color={t.c.textDim} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            {rider && order.riderStatus === 'ASSIGNED' ? (
              <>
                <T w="bold">{rider.name} · ★ {rider.rating}</T>
                <T v="small" dim>{rider.vehicle} · {rider.plate}</T>
              </>
            ) : (
              <>
                <T w="bold">{order.riderStatus === 'OFFERED' ? 'Finding a rider near you…' : 'A rider will be assigned soon'}</T>
                <T v="small" dim>We'll show their details here</T>
              </>
            )}
          </View>
          {rider && order.riderStatus === 'ASSIGNED' ? (
            <IconButton name="phone" label={`Call ${rider.name}`} bg={t.c.cardAlt} onPress={() => setCalling(true)} />
          ) : null}
        </Card>
      ) : null}

      {closed ? (
        <Card style={{ marginTop: 12 }}>
          <T w="bold">{order.payment === 'CASH' ? 'Nothing to pay' : `Refund of ₹${order.bill.total} started`}</T>
          <T v="small" dim>{order.payment === 'CASH' ? 'This was a cash order, so no money was taken.' : 'It reaches your account in 3–5 working days (demo).'}</T>
          {order.bill.pointsUsed > 0 ? <T v="small" dim>{order.bill.pointsUsed} points are back in your balance.</T> : null}
          <Gap h={12} />
          <Button label="Order something else" onPress={() => router.replace('/customer/home')} />
        </Card>
      ) : null}

      {order.rating ? (
        <Card style={{ marginTop: 12 }}>
          <T w="bold">You rated the food {order.rating.stars} ★{order.rating.riderStars ? ` and the rider ${order.rating.riderStars} ★` : ''}</T>
          {order.rating.tags.length ? <T v="small" dim>{order.rating.tags.join(' · ')}</T> : null}
          {order.rating.comment ? <T v="small" dim>"{order.rating.comment}"</T> : null}
        </Card>
      ) : null}

      {!closed ? (
        <>
          <SectionTitle title="Order status" />
          <Card><StatusSteps order={order} /></Card>
        </>
      ) : null}

      <SectionTitle title="Order details" />
      <Card>
        {order.items.map((i) => (
          <Row key={i.dishId} between style={{ paddingVertical: 4 }}>
            <Row gap={8} style={{ flex: 1 }}>
              <VegMark veg={i.veg} size={14} />
              <T v="small" style={{ flex: 1 }} numberOfLines={1}>{i.qty} × {i.name}</T>
            </Row>
            <T v="small" w="semibold">₹{i.price * i.qty}</T>
          </Row>
        ))}
        <Divider />
        <Row between><T v="small" dim>Delivery fee</T><T v="small">{order.bill.deliveryFee === 0 ? 'FREE' : `₹${order.bill.deliveryFee}`}</T></Row>
        {order.bill.discount > 0 ? <Row between><T v="small" dim>Coupon ({order.bill.couponCode})</T><T v="small" color={t.c.mint}>−₹{order.bill.discount}</T></Row> : null}
        {order.bill.pointsUsed > 0 ? <Row between><T v="small" dim>Tindy points</T><T v="small" color={t.c.mint}>−₹{order.bill.pointsUsed}</T></Row> : null}
        <Row between><T v="small" dim>GST (sample 5%)</T><T v="small">₹{order.bill.gst}</T></Row>
        <Divider />
        <Row between>
          <T w="bold">{order.payment === 'CASH' ? (order.status === 'DELIVERED' ? 'Paid in cash' : 'To pay in cash') : `Paid by ${PAYMENT_LABEL[order.payment]}${order.bank ? ` · ${order.bank}` : ''}`}</T>
          <T w="extrabold">₹{order.bill.total}</T>
        </Row>
        <T v="small" faint style={{ marginTop: 8 }}>To {order.addressLabel}: {order.addressLine} · {order.distanceKm.toFixed(1)} km</T>
        {order.pointsEarned > 0 ? (
          <Row gap={6} style={{ marginTop: 8 }}>
            <Icon name="coin" size={16} color={t.c.mint} />
            <T v="small" w="semibold" color={t.c.mint}>You earned {order.pointsEarned} Tindy points on this order</T>
          </Row>
        ) : null}
      </Card>
      {rider ? <CallSheet visible={calling} name={rider.name} role={`Your rider · ${rider.vehicle}`} onClose={() => setCalling(false)} /> : null}
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <T v="tiny" dim numberOfLines={1}>{label}</T>
    </Row>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 18, gap: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
