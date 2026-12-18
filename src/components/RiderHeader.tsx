import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useCatalog } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';
import { tapFeedback } from './Button';
import { Icon } from './Icon';
import { RoleHeader } from './RoleHeader';
import { Sheet } from './Sheet';
import { T } from './Text';
import { Badge } from './ui';

/** Header with a demo switch for which rider this phone belongs to. */
export function RiderHeader({ kicker }: { kicker: string }) {
  const t = useTheme();
  const cat = useCatalog();
  const id = useStore((s) => s.currentRiderId);
  const setRider = useStore((s) => s.setCurrentRider);
  const online = useStore((s) => s.ridersOnline);
  const [open, setOpen] = useState(false);
  const me = cat.riders.find((r) => r.id === id) ?? cat.riders[0];
  return (
    <>
      <RoleHeader
        kicker={kicker}
        title={me ? `Hi, ${me.name.split(' ')[0]}` : 'Rider'}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Switch rider (demo)"
            onPress={() => {
              tapFeedback();
              setOpen(true);
            }}
            style={{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.c.card, borderWidth: 1, borderColor: t.c.border }}
          >
            <Icon name="users" size={18} color={t.c.text} />
            <T v="small" w="bold">Switch</T>
          </Pressable>
        }
      />
      <Sheet visible={open} onClose={() => setOpen(false)} title="Which rider is this phone? (demo)">
        {cat.riders.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            onPress={() => {
              tapFeedback();
              setRider(r.id);
              setOpen(false);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5, marginBottom: 10, minHeight: 60, borderColor: r.id === id ? t.c.text : t.c.border, backgroundColor: t.c.card }}
          >
            <View style={{ flex: 1 }}>
              <T w="bold">{r.name}</T>
              <T v="small" dim>{r.vehicle} · {r.plate}</T>
            </View>
            <Badge tone={online[r.id] ? 'mint' : 'neutral'} label={online[r.id] ? 'Online' : 'Offline'} />
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}
