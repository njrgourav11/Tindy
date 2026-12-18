import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, tapFeedback } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Chip, EmptyState, Gap } from '@/components/ui';
import { useOrder } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

const TAGS = ['Tasty', 'Hot & fresh', 'Good packaging', 'On time', 'Polite rider', 'Value for money'];
const WORDS = ['', 'Bad', 'Not great', 'Okay', 'Good', 'Loved it!'];

export default function Rate() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const rate = useStore((s) => s.rate);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  if (!order) {
    return (
      <Screen header={<Header title="Rate" />}>
        <EmptyState icon="star" title="Order not found" />
      </Screen>
    );
  }

  return (
    <Screen
      keyboard
      header={<Header title="Rate your order" subtitle={`${order.restaurantName} · ${order.number}`} />}
      footer={
        <Button
          label="Submit rating"
          disabled={stars === 0}
          onPress={() => {
            if (toastIfError(rate(order.id, stars, tags, comment))) {
              useStore.getState().showToast('Thanks for your rating!', 'success');
              router.back();
            }
          }}
        />
      }
    >
      <T v="h2" w="extrabold" center>How was your food?</T>
      <Gap h={16} />
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
            accessibilityState={{ selected: n <= stars }}
            onPress={() => {
              tapFeedback();
              setStars(n);
            }}
            style={styles.star}
          >
            <Icon name={n <= stars ? 'star' : 'star-outline'} size={40} color={n <= stars ? t.c.mint : t.c.textFaint} strokeWidth={1.6} />
          </Pressable>
        ))}
      </View>
      <T v="h3" w="bold" center color={t.c.mint} style={{ minHeight: 24 }}>{WORDS[stars]}</T>
      <Gap h={20} />
      <T w="semibold" dim>What went well?</T>
      <Gap h={10} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TAGS.map((tag) => (
          <Chip key={tag} label={tag} active={tags.includes(tag)} onPress={() => setTags((x) => (x.includes(tag) ? x.filter((y) => y !== tag) : [...x, tag]))} />
        ))}
      </View>
      <Gap h={20} />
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

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 2 },
  star: { width: TOUCH + 8, height: TOUCH + 8, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 100, borderRadius: 14, borderWidth: 1, padding: 14, fontSize: 15, textAlignVertical: 'top' },
});
