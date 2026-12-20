import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Button, tapFeedback } from '@/components/Button';
import { DishArt } from '@/components/DishArt';
import { Icon } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Divider, EmptyState, Gap, Row, SectionTitle, Stepper, Toggle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { evaluateCoupon, slabLabel } from '@/logic/pricing';
import { MAX_REDEEM_SHARE, maxRedeemable } from '@/logic/rewards';
import { useAddress, useCart, useCatalog } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

export default function Cart() {
  const t = useTheme();
  const cat = useCatalog();
  const cart = useCart();
  const address = useAddress();
  const coupon = useStore((s) => s.cart.coupon);
  const settings = useStore((s) => s.settings);
  const setQty = useStore((s) => s.setQty);
  const applyCoupon = useStore((s) => s.applyCoupon);
  const points = useStore((s) => s.points);
  const usePoints = useStore((s) => s.cart.usePoints);
  const setUsePoints = useStore((s) => s.setUsePoints);
  const showToast = useStore((s) => s.showToast);
  const [code, setCode] = useState('');

  if (cart.count === 0 || !cart.view || !cart.bill) {
    return (
      <Screen header={<Header title="Cart" />}>
        <EmptyState icon="bag" title="Your cart is empty" body="Good food is a few taps away." action={<Button label="Browse restaurants" onPress={() => router.replace('/customer/home')} />} />
      </Screen>
    );
  }

  const { view, bill } = cart;
  const r = view.restaurant;
  const canPay = bill.deliverable && bill.shortBy === 0 && view.orderable;

  const tryCode = (value: string) => {
    const res = evaluateCoupon(value, cart.subtotal, cat.coupons);
    if (res.ok) {
      applyCoupon(res.coupon.code);
      setCode('');
      showToast(`${res.coupon.code} applied`, 'success');
    } else {
      showToast(res.error, 'error');
    }
  };

  return (
    <Screen
      keyboard
      header={<Header title="Your cart" subtitle={r.name} />}
      footer={
        <Button
          label={canPay ? `Proceed to pay · ₹${bill.total}` : bill.shortBy > 0 ? `Add ₹${bill.shortBy} more` : 'Not deliverable'}
          disabled={!canPay}
          iconRight={canPay ? 'chevron-right' : undefined}
          onPress={() => router.push('/customer/payment')}
        />
      }
    >
      <Card>
        <Row gap={12}>
          <View style={[styles.art, { backgroundColor: r.tint }]}>
            <DishArt kind={r.art} size={40} />
          </View>
          <View style={{ flex: 1 }}>
            <T w="bold">{r.name}</T>
            <T v="small" dim>{r.area} · {view.distanceKm.toFixed(1)} km away</T>
          </View>
        </Row>
        <Divider />
        {cart.lines.map(({ dish, qty }) => (
          <View key={dish.id} style={styles.line}>
            <View style={{ flex: 1, gap: 2, paddingRight: 8 }}>
              <Row gap={6}>
                <VegMark veg={dish.veg} size={14} />
                <T w="semibold" numberOfLines={2} style={{ flex: 1 }}>{dish.name}</T>
              </Row>
              <T v="small" dim>₹{dish.price} × {qty} = <T v="small" w="bold">₹{dish.price * qty}</T></T>
            </View>
            <Stepper qty={qty} onChange={(q) => setQty(dish.id, q)} compact />
          </View>
        ))}
        <Pressable onPress={() => router.back()} style={{ minHeight: TOUCH, justifyContent: 'center' }} accessibilityRole="button">
          <Row gap={6}>
            <Icon name="plus" size={16} color={t.c.pink} />
            <T v="small" w="bold" color={t.c.pink}>Add more items</T>
          </Row>
        </Pressable>
      </Card>

      <SectionTitle title="Deliver to" />
      <Card onPress={() => router.push('/customer/address')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="pin" size={22} color={t.c.pink} />
        <View style={{ flex: 1 }}>
          <T w="bold">{address?.label}</T>
          <T v="small" dim numberOfLines={2}>{address?.line}</T>
        </View>
        <T v="small" w="bold" color={t.c.pink}>Change</T>
      </Card>
      <Gap h={8} />
      {bill.deliverable ? (
        <Row gap={6} style={{ paddingHorizontal: 4 }}>
          <Icon name="clock" size={14} color={t.c.mint} />
          <T v="small" dim style={{ flex: 1 }}>
            {view.distanceKm.toFixed(1)} km · slab {slabLabel(settings, bill.slabIndex)} · arrives in {bill.etaMin}–{bill.etaMax} min
          </T>
        </Row>
      ) : (
        <Notice tone="danger" text={`${bill.blockedMessage}. Try another address.`} />
      )}
      {!view.orderable && bill.deliverable ? <Notice tone="danger" text={`${r.name} is closed right now.`} /> : null}
      {bill.deliverable && bill.shortBy > 0 ? (
        <Notice tone="warn" text={`Add ₹${bill.shortBy} more. Minimum order at this distance is ₹${bill.minOrder}.`} />
      ) : null}

      <SectionTitle title="Offers" />
      {bill.couponCode ? (
        <Card accent="mint" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="tag" size={20} color={t.c.mint} />
          <View style={{ flex: 1 }}>
            <T w="bold" color={t.c.mint}>{bill.couponCode} applied</T>
            <T v="small" dim>{bill.discount > 0 ? `You save ₹${bill.discount}` : `Delivery fee of ₹${bill.deliveryFeeBase} waived`}</T>
          </View>
          <Button label="Remove" variant="ghost" small block={false} onPress={() => applyCoupon(null)} />
        </Card>
      ) : (
        <>
          {coupon && bill.couponError ? (
            <Card style={{ backgroundColor: t.c.warnSoft, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <T v="small" w="semibold" color={t.c.warn} style={{ flex: 1 }}>{coupon}: {bill.couponError}</T>
              <Button label="Remove" variant="ghost" small block={false} onPress={() => applyCoupon(null)} />
            </Card>
          ) : null}
          <Row gap={8}>
            <TextInput
              value={code}
              onChangeText={(s) => setCode(s.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Enter coupon code"
              placeholderTextColor={t.c.textFaint}
              accessibilityLabel="Coupon code"
              onSubmitEditing={() => code && tryCode(code)}
              style={[styles.input, { backgroundColor: t.c.card, borderColor: t.c.border, color: t.c.text, fontFamily: t.fonts.semibold }]}
            />
            <Button label="Apply" variant="secondary" block={false} disabled={!code.trim()} onPress={() => tryCode(code)} style={{ minHeight: 52 }} />
          </Row>
          <Gap h={10} />
          {cat.coupons.map((c) => {
            const short = Math.max(0, c.minSubtotal - cart.subtotal);
            return (
              <Pressable
                key={c.code}
                accessibilityRole="button"
                accessibilityState={{ disabled: short > 0 }}
                onPress={() => {
                  tapFeedback();
                  tryCode(c.code);
                }}
                style={({ pressed }) => [styles.coupon, { borderColor: short > 0 ? t.c.border : t.c.mint, backgroundColor: t.c.card, opacity: pressed ? 0.8 : 1 }]}
              >
                <View style={[styles.couponTag, { backgroundColor: short > 0 ? t.c.cardAlt : t.c.mint }]}>
                  <T v="tiny" w="extrabold" color={short > 0 ? t.c.textDim : t.c.onAccent}>{c.code}</T>
                </View>
                <View style={{ flex: 1 }}>
                  <T w="bold">{c.title}</T>
                  <T v="small" dim>{short > 0 ? `Add ₹${short} more to unlock` : c.description}</T>
                </View>
                <T v="small" w="bold" color={short > 0 ? t.c.textFaint : t.c.mint}>{short > 0 ? 'Locked' : 'Apply'}</T>
              </Pressable>
            );
          })}
        </>
      )}

      <Gap h={4} />
      <PointsCard
        balance={points}
        usable={maxRedeemable(points, Math.max(0, bill.subtotal - bill.discount))}
        on={usePoints}
        onChange={setUsePoints}
      />

      <SectionTitle title="Bill details" />
      <Card>
        <BillRow label="Item total" value={`₹${bill.subtotal}`} />
        {bill.deliverable ? (
          <BillRow
            label={`Delivery fee (${slabLabel(settings, bill.slabIndex)})`}
            value={bill.deliveryFee === 0 && bill.deliveryFeeBase > 0 ? 'FREE' : `₹${bill.deliveryFee}`}
            strike={bill.deliveryFee === 0 && bill.deliveryFeeBase > 0 ? `₹${bill.deliveryFeeBase}` : undefined}
            mint={bill.deliveryFee === 0 && bill.deliveryFeeBase > 0}
          />
        ) : null}
        {bill.discount > 0 ? <BillRow label={`Coupon (${bill.couponCode})`} value={`−₹${bill.discount}`} mint /> : null}
        {bill.pointsUsed > 0 ? <BillRow label={`Tindy points (${bill.pointsUsed})`} value={`−₹${bill.pointsUsed}`} mint /> : null}
        <BillRow label={`GST (sample ${Math.round(bill.gstRate * 100)}%)`} value={`₹${bill.gst}`} />
        <Divider />
        <Row between>
          <T v="h3" w="extrabold">To pay</T>
          <T v="h3" w="extrabold">₹{bill.total}</T>
        </Row>
        <T v="tiny" faint style={{ marginTop: 8 }}>GST is a sample 5% for this demo, not a tax invoice.</T>
      </Card>
      <Gap h={10} />
      <Row gap={6} style={{ paddingHorizontal: 4 }}>
        <Icon name="cash" size={16} color={bill.cashAllowed ? t.c.mint : t.c.textFaint} />
        <T v="small" dim style={{ flex: 1 }}>
          {bill.cashAllowed ? 'Cash on delivery available for this address.' : `Cash on delivery is only available within ${settings.cashMaxKm} km. Pay online.`}
        </T>
      </Row>
    </Screen>
  );
}

function PointsCard({ balance, usable, on, onChange }: { balance: number; usable: number; on: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  const none = usable <= 0;
  return (
    <Card accent={on && !none ? 'mint' : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name="coin" size={22} color={none ? t.c.textFaint : t.c.mint} />
      <View style={{ flex: 1 }}>
        <T w="bold">{none ? 'Tindy points' : `Use ${usable} points`}</T>
        <T v="small" dim>
          {balance <= 0
            ? 'Earn 5% back as points on every delivered order.'
            : none
              ? `You have ${balance} points.`
              : `Save ₹${usable} · balance ${balance} · up to ${Math.round(MAX_REDEEM_SHARE * 100)}% of items`}
        </T>
      </View>
      {none ? null : <Toggle value={on} onChange={onChange} label="Use Tindy points" />}
    </Card>
  );
}

function BillRow({ label, value, mint, strike }: { label: string; value: string; mint?: boolean; strike?: string }) {
  const t = useTheme();
  return (
    <Row between style={{ paddingVertical: 4 }}>
      <T v="small" dim style={{ flex: 1 }}>{label}</T>
      <Row gap={6}>
        {strike ? <T v="small" faint style={{ textDecorationLine: 'line-through' }}>{strike}</T> : null}
        <T v="small" w="semibold" color={mint ? t.c.mint : t.c.text}>{value}</T>
      </Row>
    </Row>
  );
}

function Notice({ tone, text }: { tone: 'warn' | 'danger'; text: string }) {
  const t = useTheme();
  const bg = tone === 'warn' ? t.c.warnSoft : t.c.dangerSoft;
  const fg = tone === 'warn' ? t.c.warn : t.c.danger;
  return (
    <Card style={{ backgroundColor: bg, flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 10 }}>
      <Icon name="alert" size={18} color={fg} />
      <T v="small" w="semibold" color={fg} style={{ flex: 1 }}>{text}</T>
    </Card>
  );
}

const styles = StyleSheet.create({
  art: { width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  input: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, letterSpacing: 1 },
  coupon: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10, minHeight: 64 },
  couponTag: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
});
