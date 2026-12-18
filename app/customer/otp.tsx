import React, { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { APP } from '@/config';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Gap } from '@/components/ui';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

export default function Otp() {
  const t = useTheme();
  const { phone = '' } = useLocalSearchParams<{ phone?: string }>();
  const [code, setCode] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(30);
  const login = useStore((s) => s.login);
  const showToast = useStore((s) => s.showToast);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const verify = (value: string) => {
    if (value === APP.demoOtp) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      login(String(phone));
      router.dismissAll();
      router.replace('/customer/home');
      showToast(`Welcome to ${APP.name}!`, 'success');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setError('That code is not right. Try again.');
      setErrorKey((k) => k + 1);
      setCode('');
    }
  };

  const masked = String(phone).replace(/^(\d{5})(\d{5})$/, '$1 $2');

  return (
    <Screen keyboard header={<Header />} footer={<Button label="Verify and continue" disabled={code.length !== 4} onPress={() => verify(code)} />}>
      <T v="h1" w="extrabold">Enter the OTP</T>
      <T dim style={{ marginTop: 6 }}>Sent to +91 {masked}</T>
      <Gap h={28} />
      <CodeInput
        value={code}
        label="One-time password"
        autoFocus
        errorKey={errorKey}
        onChange={(v) => {
          setCode(v);
          setError(null);
          if (v.length === 4) verify(v);
        }}
      />
      {error ? <T v="small" color={t.c.danger} center style={{ marginTop: 12 }}>{error}</T> : null}
      <Gap h={16} />
      <Pressable
        disabled={wait > 0}
        accessibilityRole="button"
        onPress={() => {
          setWait(30);
          showToast(`OTP sent again (demo code ${APP.demoOtp})`);
        }}
        style={{ minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' }}
      >
        <T v="small" w="semibold" color={wait > 0 ? t.c.textFaint : t.c.pink}>
          {wait > 0 ? `Resend OTP in 0:${wait < 10 ? '0' : ''}${wait}` : 'Resend OTP'}
        </T>
      </Pressable>
      <Card style={{ backgroundColor: t.c.mintSoft, marginTop: 8 }}>
        <T v="small" color={t.c.mint} center>Demo OTP is <T v="small" w="extrabold" color={t.c.mint}>{APP.demoOtp}</T></T>
      </Card>
    </Screen>
  );
}
