import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PREP_OPTIONS } from '@/logic/orders';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { T } from './Text';
import { Row } from './ui';
import { VegMark } from './VegMark';

const CHIME = require('../../assets/sounds/new-order.wav');
export const REJECT_REASONS = ['Items out of stock', 'Kitchen too busy', 'Closing soon', 'Cannot deliver to this area'];

/**
 * Full-screen new-order alert for the restaurant. Rings and vibrates every few
 * seconds until the order is accepted, rejected or snoozed.
 */
export function NewOrderAlert() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const viewId = useStore((s) => s.restaurantViewId);
  const orders = useStore((s) => s.orders);
  const alerted = useStore((s) => s.alertedOrderIds);
  const accept = useStore((s) => s.restaurantAccept);
  const reject = useStore((s) => s.restaurantReject);
  const ack = useStore((s) => s.acknowledgeAlert);
  const showToast = useStore((s) => s.showToast);
  const [rejecting, setRejecting] = useState(false);
  const player = useAudioPlayer(CHIME);

  const pending = useMemo(
    () => orders.filter((o) => o.status === 'PLACED' && o.restaurantId === viewId && !alerted.includes(o.id)),
    [orders, viewId, alerted],
  );
  const order = pending[pending.length - 1]; // oldest first
  const visible = !!order;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!visible) return;
    setRejecting(false);
    let count = 0;
    const ring = () => {
      count += 1;
      try {
        player.volume = 1;
        void player.seekTo(0).catch(() => undefined);
        player.play();
      } catch {
        // Sound is a nice-to-have; never let it break the alert.
      }
      if (Platform.OS === 'android') Vibration.vibrate([0, 350, 150, 350]);
      else Vibration.vibrate();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    };
    ring();
    const id = setInterval(() => {
      if (count < 6) ring();
    }, 4000);
    return () => {
      clearInterval(id);
      Vibration.cancel();
      try {
        player.pause();
      } catch {
        // ignore
      }
    };
  }, [visible, order?.id, player]);

  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!visible) return;
    pulse.value = 0;
    pulse.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [visible, pulse]);
  const ringA = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.9 }] }));
  const bell = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.sin(pulse.value * Math.PI * 4) * 14}deg` }] }));

  if (!order) return null;

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={() => ack(order.id)}>
      <View style={[styles.wrap, { backgroundColor: 'rgba(10,10,10,0.96)', paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }} bounces={false}>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 120, height: 120 }}>
              <Animated.View style={[styles.ring, { backgroundColor: t.c.pink }, ringA]} />
              <Animated.View style={[styles.bell, { backgroundColor: t.c.pink }, bell]}>
                <Icon name="bell" size={44} color={t.c.onAccent} />
              </Animated.View>
            </View>
            <T v="display" w="extrabold" center>New order!</T>
            <T dim center>{order.number} · {order.restaurantName}</T>
            {pending.length > 1 ? <T v="small" w="bold" color={t.c.pink} center>+{pending.length - 1} more waiting</T> : null}
          </View>

          <View style={[styles.card, { backgroundColor: t.c.card }]}>
            {order.items.map((i) => (
              <Row key={i.dishId} between style={{ paddingVertical: 3 }}>
                <Row gap={8} style={{ flex: 1 }}>
                  <VegMark veg={i.veg} size={14} />
                  <T w="semibold" style={{ flex: 1 }} numberOfLines={1}>{i.qty} × {i.name}</T>
                </Row>
                <T>₹{i.price * i.qty}</T>
              </Row>
            ))}
            <View style={[styles.sep, { backgroundColor: t.c.border }]} />
            <Row between>
              <T dim>Item total</T>
              <T w="extrabold">₹{order.bill.subtotal}</T>
            </Row>
            <Row between>
              <T v="small" dim>{order.payment === 'CASH' ? 'Cash on delivery' : 'Paid online'} · {order.distanceKm.toFixed(1)} km</T>
              <T v="small" dim>to {order.addressLabel}</T>
            </Row>
          </View>

          {rejecting ? (
            <>
              <T w="bold">Why are you declining?</T>
              {REJECT_REASONS.map((r) => (
                <Button key={r} label={r} variant="secondary" onPress={() => toastIfError(reject(order.id, r)) && showToast('Order declined', 'info')} />
              ))}
              <Button label="Back" variant="ghost" onPress={() => setRejecting(false)} />
            </>
          ) : (
            <>
              <T w="bold" center>Accept and set preparation time</T>
              <Row gap={10}>
                {PREP_OPTIONS.map((m, i) => (
                  <Button
                    key={m}
                    label={`${m} min`}
                    variant={i === 0 ? 'mint' : 'secondary'}
                    style={{ flex: 1 }}
                    onPress={() => toastIfError(accept(order.id, m)) && showToast(`Accepted · ready in ${m} min`, 'success')}
                  />
                ))}
              </Row>
              <Button label="Decline order" variant="danger" onPress={() => setRejecting(true)} />
              <Button label="Decide later" variant="ghost" onPress={() => ack(order.id)} />
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  ring: { position: 'absolute', width: 96, height: 96, borderRadius: 48 },
  bell: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 18, padding: 16, gap: 4 },
  sep: { height: StyleSheet.hairlineWidth, marginVertical: 8 },
});
