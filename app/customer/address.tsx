import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Button, IconButton, tapFeedback } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Badge, Gap, Row } from '@/components/ui';
import { roadDistanceKm } from '@/logic/geo';
import { checkDelivery } from '@/logic/pricing';
import { useAddresses, useCatalog } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function AddressPicker() {
  const t = useTheme();
  const cat = useCatalog();
  const addresses = useAddresses();
  const selected = useStore((s) => s.addressId);
  const setAddress = useStore((s) => s.setAddress);
  const settings = useStore((s) => s.settings);
  const cartRestaurantId = useStore((s) => s.cart.restaurantId);
  const restaurant = cat.restaurants.find((r) => r.id === cartRestaurantId);

  return (
    <Screen header={<Header title="Choose delivery address" subtitle={restaurant ? `Fees shown for ${restaurant.name}` : undefined} />}>
      {addresses.map((a) => {
        const active = a.id === selected;
        const d = restaurant ? roadDistanceKm(restaurant.location, a.location) : null;
        const check = d !== null ? checkDelivery(d, settings) : null;
        return (
          <Pressable
            key={a.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => {
              tapFeedback();
              setAddress(a.id);
              if (router.canGoBack()) router.back();
            }}
            style={({ pressed }) => [styles.item, { backgroundColor: t.c.card, borderColor: active ? t.c.mint : t.c.border, opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={[styles.radio, { borderColor: active ? t.c.mint : t.c.textFaint }]}>
              {active ? <View style={[styles.dot, { backgroundColor: t.c.mint }]} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Row gap={8}>
                <Icon name={a.kind === 'work' ? 'store' : a.kind === 'home' ? 'home' : 'pin'} size={16} color={t.c.text} />
                <T w="bold" style={{ flex: 1 }}>{a.label}</T>
                {a.custom ? (
                  <IconButton name="edit" label={`Edit ${a.label}`} size={18} bg="transparent" onPress={() => router.push({ pathname: '/customer/address-edit', params: { id: a.id } })} />
                ) : null}
              </Row>
              <T v="small" dim>{a.line}</T>
              {a.landmark ? <T v="small" faint>{a.landmark}</T> : null}
              {check ? (
                <View style={{ marginTop: 6 }}>
                  {check.ok ? (
                    <Badge tone="mint" label={`${d?.toFixed(1)} km · ₹${check.slab.fee} delivery · min ₹${check.slab.minOrder}`} />
                  ) : (
                    <Badge tone="danger" label={check.message} />
                  )}
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      <Gap h={8} />
      <Button label="Add new address" variant="secondary" icon="plus" onPress={() => router.push('/customer/address-edit')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, marginBottom: 12 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
