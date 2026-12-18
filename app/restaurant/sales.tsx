import React from 'react';
import { View } from 'react-native';
import { OutletHeader } from '@/components/OutletHeader';
import { StatusBadge, timeOf } from '@/components/OrderBits';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, EmptyState, Row, SectionTitle, Stat } from '@/components/ui';
import { formatINR } from '@/logic/pricing';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Sales() {
  const t = useTheme();
  const viewId = useStore((s) => s.restaurantViewId);
  const all = useStore((s) => s.orders);
  const commissionPct = useStore((s) => s.settings.commissionPct);
  const orders = all.filter((o) => o.restaurantId === viewId);
  const counted = orders.filter((o) => o.status !== 'REJECTED' && o.status !== 'CANCELLED' && o.status !== 'PLACED');
  const delivered = orders.filter((o) => o.status === 'DELIVERED');
  const gross = counted.reduce((n, o) => n + o.bill.subtotal, 0);
  const commission = counted.reduce((n, o) => n + o.commission, 0);
  const avg = counted.length ? Math.round(gross / counted.length) : 0;
  const rejected = orders.filter((o) => o.status === 'REJECTED').length;

  const itemQty = new Map<string, number>();
  counted.forEach((o) => o.items.forEach((i) => itemQty.set(i.name, (itemQty.get(i.name) ?? 0) + i.qty)));
  const top = [...itemQty.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxQty = top[0]?.[1] ?? 1;

  return (
    <Screen header={<OutletHeader title="Today's sales" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Gross sales" value={formatINR(gross)} tone="mint" />
        <Stat label="Orders accepted" value={String(counted.length)} />
        <Stat label={`Commission (${commissionPct}%)`} value={formatINR(commission)} tone="pink" />
        <Stat label="Your payout" value={formatINR(gross - commission)} tone="mint" />
        <Stat label="Avg order value" value={formatINR(avg)} />
        <Stat label="Delivered / declined" value={`${delivered.length} / ${rejected}`} />
      </View>
      <T v="tiny" faint style={{ marginTop: 8 }}>Commission is set by Admin and fixed per order when it is placed.</T>

      <SectionTitle title="Top items" />
      {top.length === 0 ? (
        <EmptyState icon="chart" title="No sales yet" body="Accepted orders show up here." />
      ) : (
        <Card style={{ gap: 12 }}>
          {top.map(([name, qty]) => (
            <View key={name} style={{ gap: 4 }}>
              <Row between>
                <T v="small" w="semibold" numberOfLines={1} style={{ flex: 1 }}>{name}</T>
                <T v="small" dim>{qty} sold</T>
              </Row>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: t.c.cardAlt }}>
                <View style={{ height: 8, borderRadius: 4, width: `${Math.max(6, (qty / maxQty) * 100)}%`, backgroundColor: t.c.mint }} />
              </View>
            </View>
          ))}
        </Card>
      )}

      {orders.length > 0 ? <SectionTitle title="Recent orders" /> : null}
      {orders.slice(0, 10).map((o) => (
        <Card key={o.id} style={{ marginBottom: 8, paddingVertical: 12 }}>
          <Row between>
            <View>
              <T w="bold">{o.number}</T>
              <T v="small" faint>{timeOf(o.createdAt)} · ₹{o.bill.subtotal}</T>
            </View>
            <StatusBadge status={o.status} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
