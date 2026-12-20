import React, { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { timeOf } from '@/components/OrderBits';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, EmptyState, Row } from '@/components/ui';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Notifications() {
  const t = useTheme();
  const notices = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markNoticesRead);
  const unreadIds = notices.filter((n) => !n.read).map((n) => n.id).join(',');

  // Opening the list counts as reading it; the dots stay until the next visit.
  useEffect(() => {
    if (!unreadIds) return;
    const id = setTimeout(() => markRead(unreadIds.split(',')), 1500);
    return () => clearTimeout(id);
  }, [unreadIds, markRead]);

  return (
    <Screen header={<Header title="Notifications" subtitle="Updates on your orders" />}>
      {notices.length === 0 ? (
        <EmptyState
          icon="bell"
          title="No notifications yet"
          body="You'll get an alert here at every step of your order."
          action={<Button label="Find food" onPress={() => router.replace('/customer/home')} />}
        />
      ) : null}
      {notices.map((n) => (
        <Card key={n.id} onPress={() => router.push(`/customer/track/${n.orderId}`)} style={{ marginBottom: 10, flexDirection: 'row', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.c.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={n.title === 'Delivered' ? 'check' : n.title === 'Order declined' ? 'alert' : n.title === 'On the way' || n.title === 'Rider assigned' ? 'bike' : 'bell'} size={20} color={n.title === 'Order declined' ? t.c.danger : t.c.mint} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Row between>
              <T w="bold" style={{ flex: 1 }} numberOfLines={1}>{n.title}</T>
              <Row gap={6}>
                {!n.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.c.pink }} accessibilityLabel="Unread" /> : null}
                <T v="tiny" faint>{timeOf(n.at)}</T>
              </Row>
            </Row>
            <T v="small" dim>{n.body}</T>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
