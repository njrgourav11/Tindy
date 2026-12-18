import React from 'react';
import { View } from 'react-native';
import { timeOf } from '@/components/OrderBits';
import { RiderHeader } from '@/components/RiderHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Badge, Card, EmptyState, Row, SectionTitle, Stat } from '@/components/ui';
import { formatINR } from '@/logic/pricing';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Earnings() {
  const t = useTheme();
  const me = useStore((s) => s.currentRiderId);
  const orders = useStore((s) => s.orders);
  const done = orders.filter((o) => o.riderId === me && o.status === 'DELIVERED');
  const earned = done.reduce((n, o) => n + o.riderPay, 0);
  const cash = done.reduce((n, o) => n + o.cashToCollect, 0);
  const km = done.reduce((n, o) => n + o.distanceKm, 0);

  return (
    <Screen header={<RiderHeader kicker="Rider · Today" />}>
      <Card style={{ backgroundColor: t.c.text, gap: 4 }}>
        <T v="small" color="#B4B4B4">Today's earnings</T>
        <T v="display" w="extrabold" color={t.c.mint}>{formatINR(earned)}</T>
        <T v="small" color="#B4B4B4">{done.length} deliver{done.length === 1 ? 'y' : 'ies'} · {km.toFixed(1)} km</T>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        <Stat label="Cash in hand" value={formatINR(cash)} />
        <Stat label="To deposit" value={formatINR(cash)} tone="pink" />
      </View>
      <T v="tiny" faint style={{ marginTop: 8 }}>Demo pay rate: ₹20 per order + ₹6 per km. Cash collected is deposited at the hub.</T>

      <SectionTitle title="Deliveries" />
      {done.length === 0 ? <EmptyState icon="wallet" title="No deliveries yet" body="Completed deliveries and pay show up here." /> : null}
      {done.map((o) => (
        <Card key={o.id} style={{ marginBottom: 10, paddingVertical: 12 }}>
          <Row between>
            <View style={{ flex: 1 }}>
              <T w="bold" numberOfLines={1}>{o.restaurantName} → {o.addressLabel}</T>
              <T v="small" dim>{o.number} · {timeOf(o.deliveredAt)} · {o.distanceKm.toFixed(1)} km</T>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <T w="extrabold">+₹{o.riderPay}</T>
              {o.cashToCollect ? <Badge tone="warn" label={`Cash ₹${o.cashToCollect}`} /> : null}
            </View>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
