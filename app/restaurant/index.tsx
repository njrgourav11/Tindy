import React, { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { REJECT_REASONS } from '@/components/NewOrderAlert';
import { RiderBadge, StatusBadge, timeOf } from '@/components/OrderBits';
import { OutletHeader } from '@/components/OutletHeader';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { Badge, Card, Divider, EmptyState, Row, SectionTitle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { useNow } from '@/hooks/useNow';
import { PREP_OPTIONS, type Order } from '@/logic/orders';
import { riderById, useCatalog } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function RestaurantOrders() {
  const viewId = useStore((s) => s.restaurantViewId);
  const all = useStore((s) => s.orders);
  const orders = all.filter((o) => o.restaurantId === viewId);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const reject = useStore((s) => s.restaurantReject);
  const showToast = useStore((s) => s.showToast);

  const fresh = orders.filter((o) => o.status === 'PLACED');
  const preparing = orders.filter((o) => o.status === 'PREPARING');
  const ready = orders.filter((o) => o.status === 'READY');
  const out = orders.filter((o) => o.status === 'PICKED_UP');
  const done = orders.filter((o) => ['DELIVERED', 'REJECTED', 'CANCELLED'].includes(o.status));

  return (
    <Screen header={<OutletHeader title="Restaurant partner" />}>
      {orders.length === 0 ? (
        <EmptyState icon="bell" title="No orders yet" body="Place an order from the Customer role and it will ring here." />
      ) : null}
      {fresh.length > 0 ? <SectionTitle title={`New (${fresh.length})`} /> : null}
      {fresh.map((o) => <Ticket key={o.id} order={o} onReject={() => setRejectId(o.id)} />)}
      {preparing.length > 0 ? <SectionTitle title={`Preparing (${preparing.length})`} /> : null}
      {preparing.map((o) => <Ticket key={o.id} order={o} />)}
      {ready.length > 0 ? <SectionTitle title={`Ready for pickup (${ready.length})`} /> : null}
      {ready.map((o) => <Ticket key={o.id} order={o} />)}
      {out.length > 0 ? <SectionTitle title="Out for delivery" /> : null}
      {out.map((o) => <Ticket key={o.id} order={o} />)}
      {done.length > 0 ? <SectionTitle title="Completed" /> : null}
      {done.slice(0, 8).map((o) => <Ticket key={o.id} order={o} compact />)}

      <Sheet visible={!!rejectId} onClose={() => setRejectId(null)} title="Decline order">
        <T dim style={{ marginBottom: 12 }}>The customer sees this reason. Online payments are refunded automatically.</T>
        {REJECT_REASONS.map((r) => (
          <View key={r} style={{ marginBottom: 10 }}>
            <Button
              label={r}
              variant="secondary"
              onPress={() => {
                if (rejectId && toastIfError(reject(rejectId, r))) showToast('Order declined');
                setRejectId(null);
              }}
            />
          </View>
        ))}
      </Sheet>
    </Screen>
  );
}

function Ticket({ order, onReject, compact }: { order: Order; onReject?: () => void; compact?: boolean }) {
  const t = useTheme();
  const now = useNow(1000);
  const cat = useCatalog();
  const accept = useStore((s) => s.restaurantAccept);
  const markReady = useStore((s) => s.restaurantReady);
  const showToast = useStore((s) => s.showToast);
  const rider = riderById(cat, order.riderId);

  const readyBy = order.acceptedAt && order.prepMinutes ? order.acceptedAt + order.prepMinutes * 60_000 : null;
  const left = readyBy ? Math.max(0, Math.ceil((readyBy - now) / 60_000)) : null;

  return (
    <Card accent={order.status === 'PLACED' ? 'pink' : undefined} style={{ marginBottom: 12, gap: 8 }}>
      <Row between>
        <View style={{ flex: 1 }}>
          <T w="extrabold">{order.number}</T>
          <T v="small" faint>{timeOf(order.createdAt)} · {order.distanceKm.toFixed(1)} km · {order.payment === 'CASH' ? 'Cash' : 'Paid online'}</T>
        </View>
        <StatusBadge status={order.status} />
      </Row>
      {!compact ? (
        <>
          {order.items.map((i) => (
            <Row key={i.dishId} gap={8}>
              <VegMark veg={i.veg} size={14} />
              <T style={{ flex: 1 }} numberOfLines={1}>{i.qty} × {i.name}</T>
            </Row>
          ))}
          <Divider />
          <Row between>
            <T v="small" dim>Item total</T>
            <T w="bold">₹{order.bill.subtotal}</T>
          </Row>
        </>
      ) : (
        <T v="small" dim numberOfLines={1}>₹{order.bill.subtotal} · {order.items.length} item{order.items.length > 1 ? 's' : ''}{order.rejectReason ? ` · ${order.rejectReason}` : ''}</T>
      )}

      {order.status === 'PLACED' ? (
        <>
          <T v="small" w="semibold" dim>Accept with preparation time</T>
          <Row gap={8}>
            {PREP_OPTIONS.map((m, i) => (
              <Button key={m} label={`${m} min`} small variant={i === 0 ? 'mint' : 'secondary'} style={{ flex: 1, minHeight: 48 }}
                onPress={() => toastIfError(accept(order.id, m)) && showToast(`Accepted · ready in ${m} min`, 'success')} />
            ))}
          </Row>
          <Button label="Decline" variant="danger" small onPress={onReject} style={{ minHeight: 48 }} />
        </>
      ) : null}

      {order.status === 'PREPARING' ? (
        <>
          <Row between>
            <Badge tone="warn" icon="clock" label={left !== null ? (left > 0 ? `Ready in ${left} min` : 'Due now') : 'Preparing'} />
            <RiderBadge status={order.riderStatus} name={rider?.name} />
          </Row>
          <Button label="Mark food ready" variant="mint" icon="check" onPress={() => toastIfError(markReady(order.id)) && showToast('Marked ready. Rider notified.', 'success')} />
        </>
      ) : null}

      {order.status === 'READY' || order.status === 'PICKED_UP' ? (
        <Row between>
          <T v="small" dim>{order.status === 'READY' ? (order.riderStatus === 'ASSIGNED' ? 'Rider on the way to you' : 'Waiting for a rider') : 'Rider has the food'}</T>
          <RiderBadge status={order.riderStatus} name={rider?.name} />
        </Row>
      ) : null}
    </Card>
  );
}
