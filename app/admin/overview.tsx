import React from 'react';
import { View } from 'react-native';
import { RoleHeader } from '@/components/RoleHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Row, SectionTitle, Stat } from '@/components/ui';
import { STATUS_LABEL, type OrderStatus } from '@/logic/orders';
import { formatINR, slabLabel } from '@/logic/pricing';
import { useCatalog } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

const STATUSES: OrderStatus[] = ['PLACED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED', 'REJECTED', 'CANCELLED'];

export default function Overview() {
  const t = useTheme();
  const cat = useCatalog();
  const orders = useStore((s) => s.orders);
  const settings = useStore((s) => s.settings);
  const online = useStore((s) => s.ridersOnline);
  const closed = useStore((s) => s.closed);

  const live = orders.filter((o) => o.status !== 'REJECTED' && o.status !== 'CANCELLED');
  const gmv = live.reduce((n, o) => n + o.bill.total, 0);
  const fees = live.reduce((n, o) => n + o.bill.deliveryFee, 0);
  const discounts = live.reduce((n, o) => n + o.bill.discount + (o.bill.deliveryFeeBase - o.bill.deliveryFee), 0);
  const commission = live.filter((o) => o.status !== 'PLACED').reduce((n, o) => n + o.commission, 0);
  const riderPay = orders.filter((o) => o.status === 'DELIVERED').reduce((n, o) => n + o.riderPay, 0);
  const cash = orders.filter((o) => o.status === 'DELIVERED').reduce((n, o) => n + o.cashToCollect, 0);
  const ridersOnline = cat.riders.filter((r) => online[r.id]).length;
  const openOutlets = cat.restaurants.filter((r) => !closed[r.id]).length;
  const max = Math.max(1, ...STATUSES.map((s) => orders.filter((o) => o.status === s).length));
  const bySlab = settings.slabs.map((_, i) => live.filter((o) => o.bill.slabIndex === i).length);

  return (
    <Screen header={<RoleHeader kicker="Admin · Today" title="Overview" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Orders" value={String(orders.length)} />
        <Stat label="Gross order value" value={formatINR(gmv)} tone="mint" />
        <Stat label="Commission earned" value={formatINR(commission)} tone="pink" />
        <Stat label="Delivery fees" value={formatINR(fees)} />
        <Stat label="Discounts given" value={formatINR(discounts)} />
        <Stat label="Rider payouts" value={formatINR(riderPay)} />
        <Stat label="Cash collected" value={formatINR(cash)} />
        <Stat label="Riders online" value={`${ridersOnline} / ${cat.riders.length}`} tone="mint" />
        <Stat label="Outlets open" value={`${openOutlets} / ${cat.restaurants.length}`} />
      </View>

      <SectionTitle title="Orders by status" />
      <Card style={{ gap: 10 }}>
        {STATUSES.map((s) => {
          const n = orders.filter((o) => o.status === s).length;
          return (
            <View key={s} style={{ gap: 4 }}>
              <Row between>
                <T v="small" w="semibold">{STATUS_LABEL[s]}</T>
                <T v="small" dim>{n}</T>
              </Row>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: t.c.cardAlt }}>
                <View style={{ height: 8, borderRadius: 4, width: `${n === 0 ? 0 : Math.max(4, (n / max) * 100)}%`, backgroundColor: s === 'REJECTED' || s === 'CANCELLED' ? t.c.danger : s === 'PLACED' ? t.c.pink : t.c.mint }} />
              </View>
            </View>
          );
        })}
      </Card>

      <SectionTitle title="Orders by distance" />
      <Card style={{ gap: 8 }}>
        {settings.slabs.map((s, i) => (
          <Row key={i} between>
            <T v="small" w="semibold">{slabLabel(settings, i)}</T>
            <T v="small" dim>₹{s.fee} fee · {bySlab[i]} order{bySlab[i] === 1 ? '' : 's'}</T>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
