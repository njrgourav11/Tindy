import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCatalog } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { DishArt } from './DishArt';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';
import { Badge, Row, Toggle } from './ui';

/** Restaurant role header: which outlet you manage, and whether it's open. */
export function OutletHeader({ title }: { title: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const cat = useCatalog();
  const viewId = useStore((s) => s.restaurantViewId);
  const setView = useStore((s) => s.setRestaurantView);
  const closed = useStore((s) => !!s.closed[viewId]);
  const setClosed = useStore((s) => s.setClosed);
  const [open, setOpen] = useState(false);
  const r = cat.restaurants.find((x) => x.id === viewId) ?? cat.restaurants[0];
  if (!r) return null;
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8, backgroundColor: t.c.bg, borderBottomColor: t.c.border }]}>
      <Row between>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Outlet ${r.name}. Change outlet`}
          onPress={() => {
            tapFeedback();
            setOpen(true);
          }}
          style={{ flex: 1, minHeight: TOUCH, justifyContent: 'center' }}
        >
          <T v="tiny" w="bold" color={t.c.pink} style={{ letterSpacing: 1 }}>{title.toUpperCase()}</T>
          <Row gap={6}>
            <T v="h3" w="extrabold" numberOfLines={1} style={{ flexShrink: 1 }}>{r.name}</T>
            <Icon name="chevron-down" size={18} color={t.c.text} />
          </Row>
        </Pressable>
        <View style={{ alignItems: 'flex-end' }}>
          <T v="tiny" w="bold" color={closed ? t.c.danger : t.c.mint}>{closed ? 'CLOSED' : 'OPEN'}</T>
          <Toggle value={!closed} onChange={(v) => setClosed(r.id, !v)} label="Accepting orders" />
        </View>
      </Row>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Switch outlet (demo)">
        {cat.restaurants.map((x) => (
          <Pressable
            key={x.id}
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              setView(x.id);
              setOpen(false);
            }}
            style={[styles.item, { backgroundColor: x.id === viewId ? t.c.mintSoft : t.c.card, borderColor: x.id === viewId ? t.c.mint : t.c.border }]}
          >
            <View style={[styles.art, { backgroundColor: x.tint }]}><DishArt kind={x.art} size={36} /></View>
            <View style={{ flex: 1 }}>
              <T w="bold" numberOfLines={1}>{x.name}</T>
              <T v="small" dim>{x.area}</T>
            </View>
            <OutletCount id={x.id} />
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

function OutletCount({ id }: { id: string }) {
  const n = useStore((s) => s.orders.filter((o) => o.restaurantId === id && o.status === 'PLACED').length);
  return n > 0 ? <Badge tone="pink" label={`${n} new`} /> : null;
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1, marginBottom: 8, minHeight: 60 },
  art: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
