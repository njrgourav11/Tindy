import React from 'react';
import { confirm } from '@/lib/confirm';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { RoleHeader } from '@/components/RoleHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Card, Divider, Gap, NumberStepper, Row, SectionTitle, Toggle } from '@/components/ui';
import { DEFAULT_SETTINGS, HARD_MAX_KM, PAUSE_THRESHOLD_KM, slabLabel } from '@/logic/pricing';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

export default function PricingSettings() {
  const t = useTheme();
  const settings = useStore((s) => s.settings);
  const setSlab = useStore((s) => s.setSlab);
  const update = useStore((s) => s.updateSettings);

  return (
    <Screen header={<RoleHeader kicker="Admin · Settings" title="Pricing & coverage" />}>
      <Card style={{ backgroundColor: t.c.mintSoft, flexDirection: 'row', gap: 8 }}>
        <T v="small" color={t.c.mint} style={{ flex: 1 }}>Changes apply to the customer app instantly: fees, minimums and which restaurants can deliver.</T>
      </Card>

      <SectionTitle title="Distance fees" />
      {settings.slabs.map((s, i) => (
        <Card key={i} style={{ marginBottom: 10, gap: 8 }}>
          <Row between>
            <T w="extrabold">{slabLabel(settings, i)}</T>
            <T v="small" dim>ETA {s.etaMin}–{s.etaMax} min</T>
          </Row>
          <Row between>
            <T v="small" dim>Delivery fee</T>
            <NumberStepper value={s.fee} step={5} min={0} max={300} format={(v) => `₹${v}`} onChange={(v) => setSlab(i, { fee: v })} />
          </Row>
          <Row between>
            <T v="small" dim>Minimum order</T>
            <NumberStepper value={s.minOrder} step={10} min={0} max={1000} format={(v) => `₹${v}`} onChange={(v) => setSlab(i, { minOrder: v })} />
          </Row>
        </Card>
      ))}

      <SectionTitle title="Coverage" />
      <Card style={{ gap: 4 }}>
        <Row between>
          <View style={{ flex: 1 }}>
            <T w="semibold">Maximum radius</T>
            <T v="small" dim>Hard limit {HARD_MAX_KM} km</T>
          </View>
          <NumberStepper value={settings.maxRadiusKm} min={1} max={HARD_MAX_KM} format={(v) => `${v} km`} onChange={(v) => update({ maxRadiusKm: v })} />
        </Row>
        <Divider />
        <Row between>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <T w="semibold">Pause orders beyond {PAUSE_THRESHOLD_KM} km</T>
            <T v="small" dim>For rain, rush hour or rider shortage</T>
          </View>
          <Toggle value={settings.pauseBeyond6Km} onChange={(v) => update({ pauseBeyond6Km: v })} label={`Pause orders beyond ${PAUSE_THRESHOLD_KM} km`} tone="pink" />
        </Row>
        <Divider />
        <Row between>
          <View style={{ flex: 1 }}>
            <T w="semibold">Cash on delivery</T>
            <T v="small" dim>Allowed up to {settings.cashMaxKm} km</T>
          </View>
        </Row>
      </Card>

      <SectionTitle title="Commission" />
      <Card>
        <Row between>
          <View style={{ flex: 1 }}>
            <T w="semibold">Restaurant commission</T>
            <T v="small" dim>Applied to new orders</T>
          </View>
          <NumberStepper value={settings.commissionPct} min={0} max={50} format={(v) => `${v}%`} onChange={(v) => update({ commissionPct: v })} />
        </Row>
      </Card>
      <Gap h={20} />
      <Button
        label="Restore default pricing"
        variant="ghost"
        icon="refresh"
        onPress={() =>
          confirm('Restore defaults?', 'Fees, minimums, radius, pause and commission go back to the standard values.', 'Restore', () =>
            update({ ...DEFAULT_SETTINGS, slabs: DEFAULT_SETTINGS.slabs.map((s) => ({ ...s })) }), 'Cancel', false)
        }
      />
    </Screen>
  );
}
