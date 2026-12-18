import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { itemsSummary, StatusBadge, timeOf } from '@/components/OrderBits';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, EmptyState, Row, SectionTitle } from '@/components/ui';
import { isActive, type Order } from '@/logic/orders';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Orders() {
  const orders = useStore((s) => s.orders);
  const active = orders.filter(isActive);
  const past = orders.filter((o) => !isActive(o));
  return (
    <Screen>
      <T v="h1" w="extrabold">Your orders</T>
      {orders.length === 0 ? (
        <EmptyState icon="receipt" title="No orders yet" body="When you place an order, you can track it here." action={<Button label="Find food" onPress={() => router.navigate('/customer/home')} />} />
      ) : null}
      {active.length > 0 ? <SectionTitle title="In progress" /> : null}
      {active.map((o) => <OrderCard key={o.id} order={o} />)}
      {past.length > 0 ? <SectionTitle title="Past orders" /> : null}
      {past.map((o) => <OrderCard key={o.id} order={o} />)}
    </Screen>
  );
}

function OrderCard({ order }: { order: Order }) {
  const t = useTheme();
  const live = isActive(order);
  return (
    <Card accent={live ? 'mint' : undefined} onPress={() => router.push(`/customer/track/${order.id}`)} style={{ marginBottom: 12, gap: 6 }}>
      <Row between>
        <T w="bold" style={{ flex: 1 }} numberOfLines={1}>{order.restaurantName}</T>
        <StatusBadge status={order.status} />
      </Row>
      <T v="small" dim numberOfLines={2}>{itemsSummary(order)}</T>
      <Row between>
        <T v="small" faint>{order.number} · {timeOf(order.createdAt)}</T>
        <T w="bold">₹{order.bill.total}</T>
      </Row>
      {live ? (
        <View style={{ marginTop: 4 }}>
          <T v="small" w="bold" color={t.c.mint}>Track order →</T>
        </View>
      ) : order.status === 'DELIVERED' && !order.rating ? (
        <View style={{ marginTop: 4 }}>
          <T v="small" w="bold" color={t.c.pink}>Rate this order →</T>
        </View>
      ) : null}
    </Card>
  );
}
