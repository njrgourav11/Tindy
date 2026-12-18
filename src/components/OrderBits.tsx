import React from 'react';
import { View } from 'react-native';
import { STATUS_FLOW, STATUS_LABEL, flowIndex, type Order, type OrderStatus, type RiderStatus } from '@/logic/orders';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { T } from './Text';
import { Badge, type BadgeTone } from './ui';

const TONE: Record<OrderStatus, BadgeTone> = {
  PLACED: 'pink', PREPARING: 'warn', READY: 'mint', PICKED_UP: 'mint', DELIVERED: 'neutral', REJECTED: 'danger', CANCELLED: 'danger',
};
export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge label={STATUS_LABEL[status]} tone={TONE[status]} />;
}

const RIDER_LABEL: Record<RiderStatus, string> = { UNASSIGNED: 'No rider', OFFERED: 'Offered', ASSIGNED: 'Rider assigned' };
export function RiderBadge({ status, name }: { status: RiderStatus; name?: string }) {
  const tone: BadgeTone = status === 'ASSIGNED' ? 'mint' : status === 'OFFERED' ? 'warn' : 'neutral';
  return <Badge icon="bike" label={name && status !== 'UNASSIGNED' ? `${RIDER_LABEL[status]} · ${name.split(' ')[0]}` : RIDER_LABEL[status]} tone={tone} />;
}

export function timeOf(ms: number | null | undefined): string {
  if (!ms) return '';
  const d = new Date(ms);
  let h = d.getHours();
  const m = d.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m < 10 ? '0' : ''}${m} ${ap}`;
}

const STEP_TEXT: Record<OrderStatus, string> = {
  PLACED: 'Order placed', PREPARING: 'Preparing', READY: 'Ready', PICKED_UP: 'Picked up', DELIVERED: 'Delivered', REJECTED: '', CANCELLED: '',
};

/** Vertical progress through PLACED → DELIVERED with times. */
export function StatusSteps({ order }: { order: Order }) {
  const t = useTheme();
  const at: Partial<Record<OrderStatus, number | null>> = {
    PLACED: order.createdAt, PREPARING: order.acceptedAt, READY: order.readyAt, PICKED_UP: order.pickedUpAt, DELIVERED: order.deliveredAt,
  };
  const current = flowIndex(order.status);
  return (
    <View>
      {STATUS_FLOW.map((s, i) => {
        const done = i <= current;
        const active = i === current && order.status !== 'DELIVERED';
        const last = i === STATUS_FLOW.length - 1;
        const dot = done ? t.c.mint : t.c.cardAlt;
        return (
          <View key={s} style={{ flexDirection: 'row', gap: 12, minHeight: last ? 28 : 44 }}>
            <View style={{ alignItems: 'center', width: 24 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: dot, alignItems: 'center', justifyContent: 'center', borderWidth: active ? 3 : 0, borderColor: t.c.mintSoft }}>
                {done ? <Icon name="check" size={14} color={t.c.onAccent} strokeWidth={3} /> : null}
              </View>
              {!last ? <View style={{ flex: 1, width: 2, backgroundColor: i < current ? t.c.mint : t.c.border, marginVertical: 2 }} /> : null}
            </View>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 }}>
              <T w={active ? 'bold' : done ? 'semibold' : 'regular'} color={done ? t.c.text : t.c.textFaint}>{STEP_TEXT[s]}</T>
              <T v="small" faint>{timeOf(at[s])}</T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function itemsSummary(o: Order): string {
  return o.items.map((i) => `${i.qty} × ${i.name}`).join(', ');
}
