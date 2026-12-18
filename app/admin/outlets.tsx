import React from 'react';
import { View } from 'react-native';
import { DishArt } from '@/components/DishArt';
import { RoleHeader } from '@/components/RoleHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Badge, Card, Row, Toggle } from '@/components/ui';
import { isActive } from '@/logic/orders';
import { useRestaurantViews } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Outlets() {
  const t = useTheme();
  const views = useRestaurantViews();
  const setClosed = useStore((s) => s.setClosed);
  const orders = useStore((s) => s.orders);
  const open = views.filter((v) => !v.closed).length;
  return (
    <Screen header={<RoleHeader kicker="Admin · Restaurants" title="Outlets" right={<Badge tone="mint" label={`${open} open`} />} />}>
      <T v="small" dim style={{ marginBottom: 12 }}>Distances are from the customer's selected address. Closing an outlet hides ordering in the customer app straight away.</T>
      {views.map((v) => {
        const active = orders.filter((o) => o.restaurantId === v.restaurant.id && isActive(o)).length;
        return (
          <Card key={v.restaurant.id} style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
            <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: v.restaurant.tint, alignItems: 'center', justifyContent: 'center', opacity: v.closed ? 0.4 : 1 }}>
              <DishArt kind={v.restaurant.art} size={40} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="bold" numberOfLines={1}>{v.restaurant.name}</T>
              <T v="small" dim numberOfLines={1}>{v.restaurant.area} · {v.distanceKm.toFixed(1)} km</T>
              <Row gap={6}>
                {v.closed ? <Badge tone="danger" label="Closed" /> : v.check.ok ? <Badge tone="mint" label={`₹${v.check.slab.fee} fee`} /> : <Badge tone="warn" label={v.check.reason === 'PAUSED' ? 'Paused' : 'Out of range'} />}
                {active ? <Badge tone="pink" label={`${active} live`} /> : null}
              </Row>
            </View>
            <Toggle value={!v.closed} onChange={(on) => setClosed(v.restaurant.id, !on)} label={`${v.restaurant.name} open`} />
          </Card>
        );
      })}
      <T v="tiny" faint center style={{ marginTop: 8, color: t.c.textFaint }}>Mock data for the demo.</T>
    </Screen>
  );
}
