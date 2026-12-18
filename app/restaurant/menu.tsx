import React, { useMemo } from 'react';
import { View } from 'react-native';
import { DishArt } from '@/components/DishArt';
import { OutletHeader } from '@/components/OutletHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Row, SectionTitle, Toggle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { useMenu } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function MenuStock() {
  const t = useTheme();
  const viewId = useStore((s) => s.restaurantViewId);
  const menu = useMenu(viewId);
  const outOfStock = useStore((s) => s.outOfStock);
  const setStock = useStore((s) => s.setStock);
  const soldOut = menu.filter((d) => outOfStock[d.id]).length;

  const sections = useMemo(() => {
    const out: { title: string; dishes: typeof menu }[] = [];
    menu.forEach((d) => {
      const s = out.find((x) => x.title === d.section);
      if (s) s.dishes.push(d);
      else out.push({ title: d.section, dishes: [d] });
    });
    return out;
  }, [menu]);

  return (
    <Screen header={<OutletHeader title="Menu & stock" />}>
      <Card style={{ backgroundColor: soldOut ? t.c.warnSoft : t.c.mintSoft }}>
        <T w="bold" color={soldOut ? t.c.warn : t.c.mint}>
          {soldOut ? `${soldOut} item${soldOut > 1 ? 's' : ''} sold out` : 'Everything is in stock'}
        </T>
        <T v="small" dim>Switch an item off and customers see "Sold out" straight away.</T>
      </Card>
      {sections.map((s) => (
        <View key={s.title}>
          <SectionTitle title={s.title} />
          {s.dishes.map((d) => {
            const inStock = !outOfStock[d.id];
            return (
              <Card key={d.id} style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                <View style={{ opacity: inStock ? 1 : 0.35 }}><DishArt kind={d.art} size={48} /></View>
                <View style={{ flex: 1 }}>
                  <Row gap={6}>
                    <VegMark veg={d.veg} size={13} />
                    <T w="semibold" numberOfLines={1} style={{ flex: 1 }}>{d.name}</T>
                  </Row>
                  <T v="small" color={inStock ? t.c.textDim : t.c.warn}>₹{d.price} · {inStock ? 'In stock' : 'Sold out'}</T>
                </View>
                <Toggle value={inStock} onChange={(v) => setStock(d.id, v)} label={`${d.name} in stock`} />
              </Card>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
