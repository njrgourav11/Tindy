import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { APP } from '@/config';
import { Button } from '@/components/Button';
import { DishArt } from '@/components/DishArt';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Gap, Row } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useTheme } from '@/theme';

export default function Login() {
  const t = useTheme();
  const [phone, setPhone] = useState('');
  const valid = /^[6-9]\d{9}$/.test(phone);
  const showError = phone.length === 10 && !valid;

  return (
    <Screen keyboard footer={
      <Button
        label="Get OTP"
        iconRight="chevron-right"
        disabled={!valid}
        onPress={() => router.push({ pathname: '/customer/otp', params: { phone } })}
      />
    }>
      <Gap h={12} />
      <Logo size={36} />
      <View style={styles.art}>
        {(['biryani', 'thali', 'chhenapoda', 'momo'] as const).map((k, i) => (
          <View key={k} style={[styles.artBubble, { backgroundColor: t.c.card, transform: [{ rotate: `${(i - 1.5) * 6}deg` }] }]}>
            <DishArt kind={k} size={56} />
          </View>
        ))}
      </View>
      <T v="h1" w="extrabold">{APP.tagline}</T>
      <T dim style={{ marginTop: 6 }}>The best of {APP.city}, delivered hot. Log in or sign up with your phone number.</T>
      <Gap h={24} />
      <T v="small" w="semibold" dim style={{ marginBottom: 8 }}>Phone number</T>
      <Row gap={10}>
        <View style={[styles.cc, { backgroundColor: t.c.card, borderColor: t.c.border }]}>
          <T w="bold">+91</T>
        </View>
        <TextInput
          value={phone}
          onChangeText={(s) => setPhone(s.replace(/\D/g, '').slice(0, 10))}
          keyboardType="number-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          maxLength={10}
          placeholder="98765 43210"
          placeholderTextColor={t.c.textFaint}
          accessibilityLabel="Phone number"
          style={[styles.input, { backgroundColor: t.c.card, borderColor: showError ? t.c.danger : t.c.border, color: t.c.text, fontFamily: t.fonts.semibold }]}
        />
      </Row>
      {showError ? <T v="small" color={t.c.danger} style={{ marginTop: 6 }}>Indian mobile numbers start with 6, 7, 8 or 9</T> : null}
      <Gap h={16} />
      <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: t.c.mintSoft }}>
        <Icon name="info" size={18} color={t.c.mint} />
        <T v="small" color={t.c.mint} style={{ flex: 1 }}>Demo: any 10-digit mobile number works. No SMS is sent.</T>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 28 },
  artBubble: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  cc: { height: 56, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  input: { flex: 1, height: 56, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, fontSize: 18, letterSpacing: 1 },
});
