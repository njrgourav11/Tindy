import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, tapFeedback } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Chip, EmptyState, Gap } from '@/components/ui';
import { riderById, useCatalog, useOrder } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

const FOOD_TAGS = ['Tasty', 'Hot & fresh', 'Good packaging', 'Good portion', 'Value for money'];
const RIDER_TAGS = ['On time', 'Polite', 'Handled with care', 'Easy to find'];
const WORDS = ['', 'Bad', 'Not great', 'Okay', 'Good', 'Loved it!'];

export default function Rate() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const cat = useCatalog();
  const rate = useStore((s) => s.rate);
  const [stars, setStars] = useState(0);
  const [riderStars, setRiderStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  if (!order) {
    return (
      <Screen header={<Header title="Rate" />}>
        <EmptyState icon="star" title="Order not found" action={<Button label="Go home" onPress={() => router.replace('/customer/home')} />} />
      </Screen>
    );
  }
  if (order.rating) {
    return (
      <Screen header={<Header title="Rate your order" />}>
        <EmptyState icon="star" title="Thanks, you've rated this order" action={<Button label="Back to order" onPress={() => router.back()} />} />
      </Screen>
    );
  }

  const rider = riderById(cat, order.riderId);
  const toggle = (tag: string) => setTags((x) => (x.includes(tag) ? x.filter((y) => y !== tag) : [...x, tag]));

  return (
    <Screen
      keyboard
      header={<Header title="Rate your order" subtitle={`${order.restaurantName} · ${order.number}`} />}
      footer={
        <Button
          label={stars === 0 ? 'Rate the food to submit' : 'Submit rating'}
          disabled={stars === 0}
          onPress={() => {
            if (toastIfError(rate(order.id, stars, rider && riderStars > 0 ? riderStars : null, tags, comment))) {
              useStore.getState().showToast('Thanks for your rating!', 'success');
              if (router.canGoBack()) router.back();
              else router.replace(`/customer/track/${order.id}`);
            }
          }}
        />
      }
    >
      <Card>
        <T v="h3" w="extrabold" center>How was the food?</T>
        <T v="small" dim center>{order.restaurantName}</T>
        <Gap h={8} />
        <Stars value={stars} onChange={setStars} label="food" />
        <T w="bold" center color={t.c.mint} style={{ minHeight: 22 }}>{WORDS[stars]}</T>
        <Gap h={8} />
        <View style={styles.tags}>
          {FOOD_TAGS.map((tag) => <Chip key={tag} label={tag} active={tags.includes(tag)} onPress={() => toggle(tag)} />)}
        </View>
      </Card>

      {rider ? (
        <>
          <Gap h={12} />
          <Card>
            <T v="h3" w="extrabold" center>How was {rider.name.split(' ')[0]}?</T>
            <T v="small" dim center>Your delivery partner · optional</T>
            <Gap h={8} />
            <Stars value={riderStars} onChange={setRiderStars} label="rider" />
            <T w="bold" center color={t.c.mint} style={{ minHeight: 22 }}>{WORDS[riderStars]}</T>
            <Gap h={8} />
            <View style={styles.tags}>
              {RIDER_TAGS.map((tag) => <Chip key={tag} label={tag} active={tags.includes(tag)} onPress={() => toggle(tag)} />)}
            </View>
          </Card>
        </>
      ) : null}

      <Gap h={12} />
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Anything else? (optional)"
        placeholderTextColor={t.c.textFaint}
        multiline
        maxLength={300}
        accessibilityLabel="Comment"
        style={[styles.input, { backgroundColor: t.c.card, borderColor: t.c.border, color: t.c.text, fontFamily: t.fonts.regular }]}
      />
    </Screen>
  );
}

function Stars({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const t = useTheme();
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          accessibilityRole="button"
          accessibilityLabel={`Rate ${label} ${n} star${n > 1 ? 's' : ''}`}
          accessibilityState={{ selected: n <= value }}
          onPress={() => {
            tapFeedback();
            onChange(n);
          }}
          style={styles.star}
        >
          <Icon name={n <= value ? 'star' : 'star-outline'} size={36} color={n <= value ? t.c.mint : t.c.textFaint} strokeWidth={1.6} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center' },
  star: { width: TOUCH + 4, height: TOUCH + 4, alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  input: { minHeight: 96, borderRadius: 14, borderWidth: 1, padding: 14, fontSize: 15, textAlignVertical: 'top' },
});
