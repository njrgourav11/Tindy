import React from 'react';
import { confirm } from '@/lib/confirm';
import { View } from 'react-native';
import { router } from 'expo-router';
import { APP } from '@/config';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Divider, Gap, Row } from '@/components/ui';
import { useAddress } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function Account() {
  const t = useTheme();
  const session = useStore((s) => s.session);
  const orders = useStore((s) => s.orders);
  const logout = useStore((s) => s.logout);
  const address = useAddress();
  const delivered = orders.filter((o) => o.status === 'DELIVERED');
  const saved = delivered.reduce((n, o) => n + o.bill.discount + (o.bill.deliveryFeeBase - o.bill.deliveryFee), 0);

  return (
    <Screen>
      <Row gap={14}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.c.pink, alignItems: 'center', justifyContent: 'center' }}>
          <T v="h1" w="extrabold" color={t.c.onAccent}>{session.name[0]}</T>
        </View>
        <View style={{ flex: 1 }}>
          <T v="h2" w="extrabold">{session.name}</T>
          <T dim>+91 {session.phone ?? '—'}</T>
        </View>
      </Row>
      <Gap h={16} />
      <Row gap={12}>
        <Card style={{ flex: 1 }}>
          <T v="small" dim>Orders</T>
          <T v="h2" w="extrabold">{orders.length}</T>
        </Card>
        <Card style={{ flex: 1 }}>
          <T v="small" dim>You saved</T>
          <T v="h2" w="extrabold" color={t.c.mint}>₹{saved}</T>
        </Card>
      </Row>
      <Gap h={16} />
      <Card style={{ paddingVertical: 4 }}>
        <Item icon="pin" title="Saved addresses" sub={`Delivering to ${address?.label ?? '—'}`} onPress={() => router.push('/customer/address')} />
        <Divider />
        <Item icon="receipt" title="Your orders" sub="Track, reorder and rate" onPress={() => router.navigate('/customer/orders')} />
        <Divider />
        <Item icon="tag" title="Offers" sub="TINDY50 · FREEDEL" onPress={() => useStore.getState().showToast('Apply offers in your cart')} />
        <Divider />
        <Item icon="info" title="Help & support" sub="Chat is off in this demo" onPress={() => useStore.getState().showToast('Support chat is turned off in this demo')} />
      </Card>
      <Gap h={16} />
      <Button
        label="Log out"
        variant="ghost"
        icon="logout"
        onPress={() =>
          confirm('Log out?', 'You can log in again with any number and OTP 1234.', 'Log out', () => {
            logout();
            router.replace('/customer/login');
          })
        }
      />
      <Gap h={28} />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <LogoMark size={40} />
        <T w="bold">{APP.name}</T>
        <T v="small" dim>{APP.tagline}</T>
        <T v="tiny" faint>{APP.city}, {APP.state} · v{APP.version}</T>
      </View>
    </Screen>
  );
}

function Item({ icon, title, sub, onPress }: { icon: IconName; title: string; sub: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 0, paddingVertical: 10, backgroundColor: 'transparent' }}>
      <Icon name={icon} size={20} color={t.c.mint} />
      <View style={{ flex: 1 }}>
        <T w="semibold">{title}</T>
        <T v="small" dim>{sub}</T>
      </View>
      <Icon name="chevron-right" size={18} color={t.c.textFaint} />
    </Card>
  );
}
