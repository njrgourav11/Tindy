import React, { useState } from 'react';
import { Share, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { APP } from '@/config';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { timeOf } from '@/components/OrderBits';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/Text';
import { Card, Divider, Gap, Row } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import type { PricingSettings } from '@/logic/pricing';
import { EARN_RATE, MAX_REDEEM_SHARE, REFERRAL_BONUS, referralCode } from '@/logic/rewards';
import { useAddresses, useUnreadNotices } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

function helpItems(settings: PricingSettings): { q: string; a: string }[] {
  const fees = settings.slabs.map((sl, i) => `₹${sl.fee} ${i === 0 ? 'up to' : 'to'} ${sl.maxKm} km`).join(', ');
  return [
  { q: 'Where is my order?', a: 'Open Orders and tap the order. The map shows your rider live, with an arrival time. You also get an alert at every step.' },
  { q: 'Why do I need a delivery code?', a: 'Your rider marks the order delivered only after you tell them the 4-digit code on your tracking screen. It stops orders being marked delivered by mistake.' },
  { q: 'How is the delivery fee worked out?', a: `By distance from the restaurant: ${fees}. Each distance band has its own minimum order.` },
  { q: 'Can I cancel?', a: 'Yes, free of charge until the restaurant accepts your order. Online payments and points are refunded.' },
  { q: 'When can I pay cash?', a: `Cash on delivery is available for addresses within ${settings.cashMaxKm} km of the restaurant.` },
  ];
}

export default function Account() {
  const t = useTheme();
  const session = useStore((s) => s.session);
  const orders = useStore((s) => s.orders);
  const points = useStore((s) => s.points);
  const pointsLog = useStore((s) => s.pointsLog);
  const logout = useStore((s) => s.logout);
  const setName = useStore((s) => s.setName);
  const showToast = useStore((s) => s.showToast);
  const settings = useStore((s) => s.settings);
  const addressCount = useAddresses().length;
  const unread = useUnreadNotices();
  const [sheet, setSheet] = useState<'points' | 'name' | 'help' | null>(null);
  const [draftName, setDraftName] = useState(session.name);
  const [openQ, setOpenQ] = useState<number | null>(0);

  const delivered = orders.filter((o) => o.status === 'DELIVERED');
  const saved = delivered.reduce((n, o) => n + o.bill.discount + o.bill.pointsUsed + (o.bill.deliveryFeeBase - o.bill.deliveryFee), 0);
  const code = referralCode(session.name, session.phone);

  const share = async () => {
    try {
      await Share.share({
        message: `Order from the best of ${APP.city} on ${APP.name}. Use my code ${code} when you sign up and we both get ${REFERRAL_BONUS} points.`,
      });
    } catch {
      showToast('Sharing is not available on this device', 'error');
    }
  };

  return (
    <Screen>
      <Row gap={14}>
        <View style={[styles.avatar, { backgroundColor: t.c.pink }]}>
          <T v="h1" w="extrabold" color={t.c.onAccent}>{session.name[0] ?? '?'}</T>
        </View>
        <View style={{ flex: 1 }}>
          <T v="h2" w="extrabold" numberOfLines={1}>{session.name}</T>
          <T dim>+91 {session.phone ?? '—'}</T>
        </View>
        <Button label="Edit" icon="edit" small block={false} variant="ghost" onPress={() => { setDraftName(session.name); setSheet('name'); }} />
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
      <Gap h={12} />

      <Card accent="mint" onPress={() => setSheet('points')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={[styles.round, { backgroundColor: t.c.mint }]}>
          <Icon name="coin" size={24} color={t.c.onAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="small" dim>Tindy points</T>
          <T v="h2" w="extrabold">{points} <T v="small" dim>= ₹{points}</T></T>
        </View>
        <Icon name="chevron-right" size={18} color={t.c.textFaint} />
      </Card>
      <Gap h={12} />

      <Card style={{ gap: 10 }}>
        <Row gap={10}>
          <Icon name="gift" size={22} color={t.c.pink} />
          <View style={{ flex: 1 }}>
            <T w="bold">Invite friends, get {REFERRAL_BONUS} points</T>
            <T v="small" dim>They get {REFERRAL_BONUS} points too, after their first order.</T>
          </View>
        </Row>
        <Row gap={10}>
          <View style={[styles.code, { borderColor: t.c.pink }]}>
            <T w="extrabold" style={{ letterSpacing: 2 }} accessibilityLabel={`Your referral code ${code.split('').join(' ')}`}>{code}</T>
          </View>
          <Button label="Share" icon="share" block={false} onPress={() => void share()} />
        </Row>
      </Card>
      <Gap h={12} />

      <Card style={{ paddingVertical: 4 }}>
        <Item icon="bell" title="Notifications" sub={unread ? `${unread} new` : 'Order updates'} onPress={() => router.push('/customer/notifications')} />
        <Divider />
        <Item icon="pin" title="Saved addresses" sub={`${addressCount} saved · add, edit or delete`} onPress={() => router.push('/customer/address')} />
        <Divider />
        <Item icon="receipt" title="Your orders" sub="Track, reorder and rate" onPress={() => router.navigate('/customer/orders')} />
        <Divider />
        <Item icon="tag" title="Offers" sub="TINDY50 · FREEDEL · apply in your cart" onPress={() => router.navigate('/customer/home')} />
        <Divider />
        <Item icon="info" title="Help & FAQs" sub="Delivery, payments, refunds" onPress={() => setSheet('help')} />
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

      <Sheet visible={sheet === 'points'} onClose={() => setSheet(null)} title="Tindy points">
        <T dim>1 point = ₹1. Earn {Math.round(EARN_RATE * 100)}% of your item total on every delivered order. Pay up to {Math.round(MAX_REDEEM_SHARE * 100)}% of your items with points in the cart.</T>
        <Gap h={12} />
        {pointsLog.map((p) => (
          <Row key={p.id} between style={{ paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.c.border }}>
            <View style={{ flex: 1 }}>
              <T w="semibold">{p.label}</T>
              <T v="tiny" faint>{p.at ? timeOf(p.at) : 'On sign-up'}</T>
            </View>
            <T w="bold" color={p.delta > 0 ? t.c.mint : t.c.text}>{p.delta > 0 ? `+${p.delta}` : p.delta}</T>
          </Row>
        ))}
        <Gap h={8} />
      </Sheet>

      <Sheet visible={sheet === 'name'} onClose={() => setSheet(null)} title="Your name">
        <TextInput
          value={draftName}
          onChangeText={setDraftName}
          autoFocus
          maxLength={30}
          placeholder="Your name"
          placeholderTextColor={t.c.textFaint}
          accessibilityLabel="Your name"
          style={[styles.input, { backgroundColor: t.c.card, borderColor: t.c.border, color: t.c.text, fontFamily: t.fonts.semibold }]}
        />
        <Gap h={12} />
        <Button
          label="Save"
          onPress={() => {
            if (toastIfError(setName(draftName))) {
              setSheet(null);
              showToast('Name updated', 'success');
            }
          }}
        />
        <Gap h={8} />
      </Sheet>

      <Sheet visible={sheet === 'help'} onClose={() => setSheet(null)} title="Help & FAQs">
        {helpItems(settings).map((h, i) => (
          <Card key={h.q} onPress={() => setOpenQ(openQ === i ? null : i)} style={{ marginBottom: 8 }}>
            <Row between>
              <T w="bold" style={{ flex: 1 }}>{h.q}</T>
              <Icon name={openQ === i ? 'minus' : 'plus'} size={18} color={t.c.textDim} />
            </Row>
            {openQ === i ? <T v="small" dim style={{ marginTop: 8 }}>{h.a}</T> : null}
          </Card>
        ))}
        <Gap h={8} />
      </Sheet>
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

const styles = StyleSheet.create({
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  code: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  input: { height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
});
