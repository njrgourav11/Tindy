import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Header, Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Chip, Gap, Row, SectionTitle } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { roadDistanceKm } from '@/logic/geo';
import { checkDelivery } from '@/logic/pricing';
import type { AddressKind, Area } from '@/logic/types';
import { useCatalog } from '@/store/selectors';
import { toastIfError, useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

/** Where the demo pretends the phone's GPS is: a lane off Gandhi Nagar. */
const DEMO_GPS = { x: 0.35, y: -0.25 };

function nearestArea(areas: Area[], p: { x: number; y: number }): Area | undefined {
  return [...areas].sort((a, b) => Math.hypot(a.location.x - p.x, a.location.y - p.y) - Math.hypot(b.location.x - p.x, b.location.y - p.y))[0];
}

export default function AddressEdit() {
  const t = useTheme();
  const cat = useCatalog();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.customAddresses.find((a) => a.id === id));
  const settings = useStore((s) => s.settings);
  const addAddress = useStore((s) => s.addAddress);
  const updateAddress = useStore((s) => s.updateAddress);
  const deleteAddress = useStore((s) => s.deleteAddress);
  const showToast = useStore((s) => s.showToast);

  const [kind, setKind] = useState<AddressKind>(existing?.kind ?? 'home');
  const [label, setLabel] = useState(existing?.kind === 'other' ? existing.label : '');
  const [line, setLine] = useState(existing?.line ?? '');
  const [landmark, setLandmark] = useState(existing?.landmark ?? '');
  const [area, setArea] = useState<Area | undefined>(existing ? nearestArea(cat.areas, existing.location) : undefined);
  const [point, setPoint] = useState(existing?.location ?? null);
  const [locating, setLocating] = useState(false);
  const [gpsUsed, setGpsUsed] = useState(false);
  const lineRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const location = point ?? area?.location ?? null;
  const reach = useMemo(() => {
    if (!location) return null;
    return cat.restaurants.filter((r) => checkDelivery(roadDistanceKm(r.location, location), settings).ok).length;
  }, [location, cat.restaurants, settings]);

  const locate = () => {
    setLocating(true);
    setTimeout(() => {
      setLocating(false);
      setPoint(DEMO_GPS);
      setArea(nearestArea(cat.areas, DEMO_GPS));
      setGpsUsed(true);
      if (!landmark) setLandmark('Near Gandhi Nagar Park');
      showToast('Location found', 'success');
      lineRef.current?.focus();
    }, 1200);
  };

  const save = () => {
    if (!location) {
      showToast('Pick your area or use your current location', 'error');
      return;
    }
    const input = { kind, label, line, landmark, location };
    if (existing) {
      if (toastIfError(updateAddress(existing.id, input))) {
        showToast('Address updated', 'success');
        router.back();
      }
      return;
    }
    const r = addAddress(input);
    if (!r.ok) {
      showToast(r.error, 'error');
      return;
    }
    showToast('Address saved and selected', 'success');
    // Close this form and the address list: the new address is already selected.
    router.dismiss(router.canDismiss() ? 2 : 1);
  };

  return (
    <Screen
      keyboard
      header={<Header title={existing ? 'Edit address' : 'Add new address'} subtitle="Berhampur" />}
      footer={<Button label={existing ? 'Save changes' : 'Save address'} onPress={save} />}
    >
      <Button
        label={locating ? 'Finding your location…' : gpsUsed ? 'Location found · use again' : 'Use my current location'}
        icon="locate"
        variant="secondary"
        disabled={locating}
        onPress={locate}
      />
      {locating ? (
        <Row gap={8} style={{ justifyContent: 'center', marginTop: 10 }}>
          <ActivityIndicator color={t.c.mint} />
          <T v="small" dim>Getting a GPS fix (demo location)</T>
        </Row>
      ) : null}

      <SectionTitle title="Area" />
      <View style={styles.wrap}>
        {cat.areas.map((a) => (
          <Chip
            key={a.name}
            label={a.name}
            active={area?.name === a.name}
            onPress={() => {
              setArea(a);
              setPoint(null);
              setGpsUsed(false);
            }}
          />
        ))}
      </View>
      {reach !== null ? (
        <Row gap={6} style={{ marginTop: 10 }}>
          <Icon name={reach > 0 ? 'check' : 'alert'} size={16} color={reach > 0 ? t.c.mint : t.c.warn} />
          <T v="small" dim style={{ flex: 1 }}>
            {reach > 0 ? `${reach} restaurants deliver here` : 'No restaurants deliver here right now'}
            {gpsUsed && area ? ` · near ${area.name}` : ''}
          </T>
        </Row>
      ) : null}

      <SectionTitle title="Address details" />
      <Field
        inputRef={lineRef}
        label="House / flat, street *"
        value={line}
        onChange={setLine}
        placeholder="e.g. Plot 12, 2nd Lane"
      />
      <Gap h={12} />
      <Field label="Landmark (helps your rider)" value={landmark} onChange={setLandmark} placeholder="e.g. Opposite SBI ATM" />

      <SectionTitle title="Save as" />
      <Row gap={8}>
        <Chip label="Home" icon={<Icon name="home" size={14} color={kind === 'home' ? t.c.onAccent : t.c.text} />} active={kind === 'home'} onPress={() => setKind('home')} />
        <Chip label="Work" icon={<Icon name="store" size={14} color={kind === 'work' ? t.c.onAccent : t.c.text} />} active={kind === 'work'} onPress={() => setKind('work')} />
        <Chip label="Other" icon={<Icon name="pin" size={14} color={kind === 'other' ? t.c.onAccent : t.c.text} />} active={kind === 'other'} onPress={() => setKind('other')} />
      </Row>
      {kind === 'other' ? (
        <>
          <Gap h={12} />
          <Field label="Name this address *" value={label} onChange={setLabel} placeholder="e.g. Friend's place" />
        </>
      ) : null}

      {existing ? (
        <>
          <Gap h={24} />
          <Card style={{ padding: 0, backgroundColor: 'transparent' }}>
            <Button
              label="Delete this address"
              icon="trash"
              variant="danger"
              onPress={() =>
                confirm('Delete this address?', `${existing.label}: ${existing.line}`, 'Delete', () => {
                  if (toastIfError(deleteAddress(existing.id))) {
                    showToast('Address deleted', 'success');
                    router.back();
                  }
                })
              }
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function Field({ label, value, onChange, placeholder, inputRef }: { label: string; value: string; onChange: (s: string) => void; placeholder: string; inputRef?: React.Ref<React.ComponentRef<typeof TextInput>> }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T v="small" w="semibold" dim>{label}</T>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.c.textFaint}
        maxLength={80}
        accessibilityLabel={label.replace(' *', '')}
        style={[styles.input, { backgroundColor: t.c.card, borderColor: t.c.border, color: t.c.text, fontFamily: t.fonts.medium }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
});
