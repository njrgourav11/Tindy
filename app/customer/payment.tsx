import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, tapFeedback } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Gap, Row, Segmented, SectionTitle } from '@/components/ui';
import type { PaymentMethod } from '@/logic/orders';
import { useCart } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

const METHODS: { id: PaymentMethod; title: string; body: string; icon: IconName }[] = [
  { id: 'UPI', title: 'UPI', body: 'Pay with any UPI app (mock)', icon: 'zap' },
  { id: 'CARD', title: 'Debit or credit card', body: 'Visa, Mastercard, RuPay (mock)', icon: 'card' },
  { id: 'NETBANKING', title: 'Net banking', body: 'All major Indian banks (mock)', icon: 'bank' },
  { id: 'CASH', title: 'Cash on delivery', body: 'Pay the rider at your door', icon: 'cash' },
];

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Bank of Baroda', 'Kotak Mahindra Bank', 'Punjab National Bank', 'Union Bank of India'];

type Phase = 'idle' | 'processing' | 'failed';

export default function Payment() {
  const t = useTheme();
  const cart = useCart();
  const settings = useStore((s) => s.settings);
  const placeOrder = useStore((s) => s.placeOrder);
  const showToast = useStore((s) => s.showToast);
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [outcome, setOutcome] = useState<'success' | 'fail'>('success');
  const [phase, setPhase] = useState<Phase>('idle');
  const [bank, setBank] = useState<string | null>(null);

  const bill = cart.bill;
  if (!bill || !cart.view || cart.count === 0) {
    return (
      <Screen header={<Header title="Payment" />}>
        <T dim center style={{ marginTop: 40 }}>Nothing to pay for. Your cart is empty.</T>
        <Gap h={16} />
        <Button label="Back to home" onPress={() => router.replace('/customer/home')} />
      </Screen>
    );
  }
  const cashBlocked = !bill.cashAllowed;

  const finish = () => {
    const r = placeOrder(method, method === 'NETBANKING' ? bank : null);
    if (!r.ok) {
      setPhase('idle');
      showToast(r.error, 'error');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    setPhase('idle');
    router.dismissAll();
    router.push(`/customer/track/${r.orderId}`);
    showToast(method === 'CASH' ? 'Order placed. Pay cash at delivery.' : 'Payment successful. Order placed!', 'success');
  };

  const pay = () => {
    if (method === 'NETBANKING' && !bank) {
      showToast('Choose your bank first', 'error');
      return;
    }
    if (method === 'CASH') {
      finish();
      return;
    }
    setPhase('processing');
    setTimeout(() => {
      if (outcome === 'fail') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
        setPhase('failed');
      } else {
        finish();
      }
    }, 1600);
  };

  return (
    <Screen
      header={<Header title="Payment" subtitle={cart.view.restaurant.name} />}
      footer={<Button label={method === 'CASH' ? `Place order · ₹${bill.total}` : method === 'NETBANKING' && !bank ? 'Choose your bank' : `Pay ₹${bill.total}`} onPress={pay} loading={phase === 'processing'} />}
    >
      <Card accent="pink">
        <Row between>
          <T dim>Amount to pay</T>
          <T v="h1" w="extrabold">₹{bill.total}</T>
        </Row>
        <T v="small" faint>{cart.count} items · {cart.view.distanceKm.toFixed(1)} km · {bill.etaMin}–{bill.etaMax} min</T>
      </Card>

      <SectionTitle title="Pay with" />
      {METHODS.map((m) => {
        const disabled = m.id === 'CASH' && cashBlocked;
        const active = method === m.id;
        return (
          <Pressable
            key={m.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled }}
            disabled={disabled}
            onPress={() => {
              tapFeedback();
              setMethod(m.id);
            }}
            style={[styles.method, { backgroundColor: t.c.card, borderColor: active ? t.c.pink : t.c.border, opacity: disabled ? 0.45 : 1 }]}
          >
            <View style={[styles.mIcon, { backgroundColor: active ? t.c.pink : t.c.cardAlt }]}>
              <Icon name={m.icon} size={20} color={active ? t.c.onAccent : t.c.text} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="bold">{m.title}</T>
              <T v="small" dim>{disabled ? `Only within ${settings.cashMaxKm} km. This address is ${cart.view?.distanceKm.toFixed(1)} km away.` : m.body}</T>
            </View>
            <View style={[styles.radio, { borderColor: active ? t.c.pink : t.c.textFaint }]}>
              {active ? <View style={[styles.dot, { backgroundColor: t.c.pink }]} /> : null}
            </View>
          </Pressable>
        );
      })}

      {method === 'NETBANKING' ? (
        <>
          <SectionTitle title="Choose your bank" />
          <Card style={{ paddingVertical: 4 }}>
            {BANKS.map((b, i) => {
              const on = bank === b;
              return (
                <Pressable
                  key={b}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    tapFeedback();
                    setBank(b);
                  }}
                  style={[styles.bank, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.c.border }]}
                >
                  <Icon name="bank" size={18} color={on ? t.c.pink : t.c.textDim} />
                  <T w={on ? 'bold' : 'medium'} style={{ flex: 1 }}>{b}</T>
                  <View style={[styles.radio, { borderColor: on ? t.c.pink : t.c.textFaint }]}>
                    {on ? <View style={[styles.dot, { backgroundColor: t.c.pink }]} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </>
      ) : null}

      {method !== 'CASH' ? (
        <>
          <SectionTitle title="Demo: payment result" />
          <Segmented
            value={outcome}
            onChange={setOutcome}
            options={[{ value: 'success', label: 'Succeeds' }, { value: 'fail', label: 'Fails' }]}
          />
          <T v="small" faint style={{ marginTop: 8 }}>No real payment is made. Pick how the mock gateway should respond.</T>
        </>
      ) : null}

      <Modal visible={phase !== 'idle'} transparent animationType="fade" statusBarTranslucent onRequestClose={() => { if (phase === 'failed') setPhase('idle'); }}>
        <View style={[styles.overlay, { backgroundColor: t.c.overlay }]}>
          <View style={[styles.dialog, { backgroundColor: t.c.card }]}>
            {phase === 'processing' ? (
              <>
                <ActivityIndicator size="large" color={t.c.mint} />
                <T v="h3" w="bold" center>Processing payment…</T>
                <T v="small" dim center>Talking to {method === 'UPI' ? 'your UPI app' : method === 'NETBANKING' && bank ? bank : 'your bank'} (mock). Don't close the app.</T>
              </>
            ) : (
              <>
                <View style={[styles.failIcon, { backgroundColor: t.c.dangerSoft }]}>
                  <Icon name="x" size={32} color={t.c.danger} strokeWidth={3} />
                </View>
                <T v="h2" w="bold" center>Payment failed</T>
                <T dim center>The bank declined this payment. No money was taken (demo).</T>
                <Button label="Try again" onPress={() => { setOutcome('success'); setPhase('idle'); }} />
                {!cashBlocked ? (
                  <Button label="Pay cash on delivery" variant="secondary" onPress={() => { setMethod('CASH'); setPhase('idle'); }} />
                ) : null}
                <Button label="Close" variant="ghost" onPress={() => setPhase('idle')} />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, marginBottom: 10, minHeight: 72 },
  mIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bank: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 24, gap: 12, alignItems: 'stretch' },
  failIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
});
