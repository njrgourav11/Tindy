import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, tapFeedback } from '@/components/Button';
import { RiderBadge, StatusBadge, timeOf } from '@/components/OrderBits';
import { RoleHeader } from '@/components/RoleHeader';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { Badge, Card, EmptyState, Row, Segmented } from '@/components/ui';
import { isActive, type Order } from '@/logic/orders';
import { riderById, useCatalog } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function AdminLive() {
  const orders = useStore((s) => s.orders);
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const list = filter === 'active' ? orders.filter(isActive) : orders;

  return (
    <Screen header={<RoleHeader kicker="Admin · Live" title="Orders" right={<Badge tone="mint" icon="zap" label={`${orders.filter(isActive).length} live`} />} />}>
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'active', label: 'Active' }, { value: 'all', label: `All (${orders.length})` }]} />
      <View style={{ height: 12 }} />
      {list.length === 0 ? <EmptyState icon="receipt" title="No live orders" body="Orders appear here the moment a customer pays." /> : null}
      {list.map((o) => <AdminOrder key={o.id} order={o} onAssign={() => setAssignFor(o.id)} />)}
      <AssignSheet orderId={assignFor} onClose={() => setAssignFor(null)} />
    </Screen>
  );
}

function AdminOrder({ order, onAssign }: { order: Order; onAssign: () => void }) {
  const t = useTheme();
  const cat = useCatalog();
  const [open, setOpen] = useState(false);
  const rider = riderById(cat, order.riderId);
  const canAssign = ['PLACED', 'PREPARING', 'READY'].includes(order.status) && order.riderStatus !== 'ASSIGNED';
  const urgent = canAssign && order.riderStatus === 'UNASSIGNED' && order.status !== 'PLACED';
  return (
    <Card accent={urgent ? 'pink' : undefined} style={{ marginBottom: 12, gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Order ${order.number}, show timeline`} onPress={() => { tapFeedback(); setOpen((x) => !x); }} style={{ gap: 6 }}>
        <Row between>
          <T w="extrabold">{order.number}</T>
          <StatusBadge status={order.status} />
        </Row>
        <T v="small" dim numberOfLines={1}>{order.restaurantName} → {order.addressLabel}</T>
        <Row between>
          <T v="small" faint>{timeOf(order.createdAt)} · {order.distanceKm.toFixed(1)} km · {order.payment === 'NETBANKING' ? 'Net banking' : order.payment === 'CASH' ? 'Cash' : order.payment}</T>
          <T w="bold">₹{order.bill.total}</T>
        </Row>
        <Row between>
          <RiderBadge status={order.riderStatus} name={rider?.name} />
          <T v="tiny" faint>{open ? 'Hide' : 'Timeline'}</T>
        </Row>
      </Pressable>
      {open ? (
        <View style={[styles.timeline, { borderLeftColor: t.c.border }]}>
          {order.timeline.map((e, i) => (
            <View key={i} style={{ marginBottom: 6 }}>
              <T v="tiny" faint>{timeOf(e.at)}</T>
              <T v="small">{e.label}</T>
            </View>
          ))}
        </View>
      ) : null}
      {canAssign ? (
        <Button label={order.riderStatus === 'OFFERED' ? 'Reassign rider' : 'Assign rider'} variant={urgent ? 'primary' : 'secondary'} icon="bike" small onPress={onAssign} style={{ minHeight: 48 }} />
      ) : null}
    </Card>
  );
}

function AssignSheet({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const t = useTheme();
  const cat = useCatalog();
  const online = useStore((s) => s.ridersOnline);
  const orders = useStore((s) => s.orders);
  const assign = useStore((s) => s.adminAssign);
  const setOnline = useStore((s) => s.setRiderOnline);
  const showToast = useStore((s) => s.showToast);
  const order = orders.find((o) => o.id === orderId);
  return (
    <Sheet visible={!!orderId} onClose={onClose} title={`Assign rider${order ? ` · ${order.number}` : ''}`}>
      <T v="small" dim style={{ marginBottom: 12 }}>The rider gets an offer and can accept or decline it in the Rider role.</T>
      {cat.riders.map((r) => {
        const isOnline = !!online[r.id];
        const busy = orders.filter((o) => isActive(o) && o.riderId === r.id && o.riderStatus === 'ASSIGNED').length;
        const declined = order?.declinedBy.includes(r.id);
        const current = order?.riderId === r.id;
        return (
          <View key={r.id} style={[styles.rider, { backgroundColor: t.c.card, borderColor: current ? t.c.mint : t.c.border }]}>
            <View style={[styles.avatar, { backgroundColor: isOnline ? t.c.mint : t.c.cardAlt }]}>
              <T w="extrabold" color={isOnline ? t.c.onAccent : t.c.textDim}>{r.name.split(' ').map((p) => p[0]).join('')}</T>
            </View>
            <View style={{ flex: 1 }}>
              <T w="bold">{r.name}</T>
              <T v="small" dim>{r.vehicle} · ★ {r.rating} · {busy} active</T>
              {declined ? <T v="tiny" color={t.c.warn}>Declined this order earlier</T> : null}
            </View>
            {isOnline ? (
              <Button label={current ? 'Offered' : 'Offer'} small block={false} variant={current ? 'secondary' : 'mint'} disabled={current}
                onPress={() => {
                  if (orderId && toastIfError(assign(orderId, r.id))) {
                    showToast(`Offered to ${r.name}`, 'success');
                    onClose();
                  }
                }}
                style={{ minHeight: 48 }}
              />
            ) : (
              <Button label="Set online" small block={false} variant="ghost" onPress={() => setOnline(r.id, true)} style={{ minHeight: 48 }} />
            )}
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  timeline: { borderLeftWidth: 2, paddingLeft: 12, marginLeft: 4 },
  rider: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
