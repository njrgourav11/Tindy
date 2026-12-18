import { describe, expect, it } from '@jest/globals';
import {
  DEFAULT_SETTINGS, checkDelivery, computeBill, evaluateCoupon, formatINR, groupIndian,
  isCashAllowed, commissionFor, riderPayout, slabLabel, type PricingSettings,
} from './pricing';
import type { Coupon } from './types';

const coupons: Coupon[] = [
  { code: 'TINDY50', title: '', description: '', kind: 'FLAT', amount: 50, minSubtotal: 299 },
  { code: 'FREEDEL', title: '', description: '', kind: 'FREE_DELIVERY', amount: 0, minSubtotal: 499 },
];
const S = DEFAULT_SETTINGS;
const bill = (subtotal: number, distanceKm: number, couponCode: string | null = null, settings: PricingSettings = S) =>
  computeBill({ subtotal, distanceKm, couponCode, coupons, settings });

describe('distance slabs', () => {
  it.each([
    [0, 25, 99, 25, 30],
    [2.9, 25, 99, 25, 30],
    [3, 25, 99, 25, 30],
    [3.1, 40, 149, 30, 40],
    [6, 40, 149, 30, 40],
    [6.1, 65, 249, 40, 50],
    [10, 65, 249, 40, 50],
    [10.1, 100, 399, 50, 60],
    [15, 100, 399, 50, 60],
  ])('%p km -> fee %p, min %p, eta %p-%p', (d, fee, min, etaMin, etaMax) => {
    const r = checkDelivery(d, S);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.slab).toEqual({ maxKm: expect.any(Number), fee, minOrder: min, etaMin, etaMax });
  });

  it('refuses beyond 15 km even if admin radius is higher', () => {
    expect(checkDelivery(15.1, S)).toMatchObject({ ok: false, reason: 'TOO_FAR' });
    expect(checkDelivery(16, { ...S, maxRadiusKm: 20 })).toMatchObject({ ok: false, reason: 'TOO_FAR' });
  });

  it('respects the admin maximum radius', () => {
    expect(checkDelivery(9, { ...S, maxRadiusKm: 8 })).toMatchObject({ ok: false, reason: 'OUTSIDE_RADIUS' });
    expect(checkDelivery(8, { ...S, maxRadiusKm: 8 }).ok).toBe(true);
  });

  it('pauses orders beyond 6 km when the switch is on', () => {
    const paused = { ...S, pauseBeyond6Km: true };
    expect(checkDelivery(6, paused).ok).toBe(true);
    expect(checkDelivery(6.1, paused)).toMatchObject({ ok: false, reason: 'PAUSED' });
  });

  it('treats bad distances as undeliverable', () => {
    expect(checkDelivery(NaN, S).ok).toBe(false);
    expect(checkDelivery(-1, S).ok).toBe(false);
  });

  it('labels slabs', () => {
    expect(slabLabel(S, 0)).toBe('0–3 km');
    expect(slabLabel(S, 3)).toBe('10–15 km');
    expect(slabLabel(S, 9)).toBe('');
  });

  it('uses admin-edited fees', () => {
    const slabs = S.slabs.map((s, i) => (i === 0 ? { ...s, fee: 15 } : s));
    expect(bill(200, 1, null, { ...S, slabs }).deliveryFee).toBe(15);
  });
});

describe('cash on delivery', () => {
  it('is allowed up to 6 km only', () => {
    expect(isCashAllowed(6, S)).toBe(true);
    expect(isCashAllowed(6.1, S)).toBe(false);
    expect(bill(300, 7).cashAllowed).toBe(false);
  });
});

describe('coupons', () => {
  it('TINDY50 gives ₹50 off from ₹299', () => {
    expect(evaluateCoupon('tindy50', 298, coupons)).toMatchObject({ ok: false });
    expect(evaluateCoupon('TINDY50', 299, coupons)).toMatchObject({ ok: true, discount: 50, freeDelivery: false });
  });
  it('FREEDEL waives delivery from ₹499', () => {
    expect(evaluateCoupon('FREEDEL', 498, coupons)).toMatchObject({ ok: false, error: 'Add ₹1 more to use FREEDEL' });
    expect(evaluateCoupon(' freedel ', 499, coupons)).toMatchObject({ ok: true, discount: 0, freeDelivery: true });
  });
  it('rejects unknown codes', () => {
    expect(evaluateCoupon('NOPE', 1000, coupons)).toEqual({ ok: false, error: 'This code is not valid' });
  });
});

describe('computeBill', () => {
  it('adds fee and 5% sample GST', () => {
    const b = bill(200, 2);
    expect(b).toMatchObject({ subtotal: 200, deliveryFee: 25, discount: 0, gst: 10, total: 235, minOrder: 99, shortBy: 0 });
  });
  it('applies TINDY50 before GST', () => {
    const b = bill(300, 4, 'TINDY50');
    // taxable 250, gst 13 (12.5 rounded), fee 40
    expect(b).toMatchObject({ discount: 50, gst: 13, deliveryFee: 40, total: 303, couponCode: 'TINDY50' });
  });
  it('FREEDEL zeroes the fee but keeps the base fee for display', () => {
    const b = bill(500, 8, 'FREEDEL');
    expect(b).toMatchObject({ deliveryFee: 0, deliveryFeeBase: 65, total: 525 });
  });
  it('keeps an ineligible coupon as an error without discount', () => {
    const b = bill(250, 2, 'TINDY50');
    expect(b.discount).toBe(0);
    expect(b.couponCode).toBeNull();
    expect(b.couponError).toBe('Add ₹49 more to use TINDY50');
  });
  it('reports the minimum order shortfall', () => {
    expect(bill(200, 7).shortBy).toBe(49);
    expect(bill(400, 12).shortBy).toBe(0);
  });
  it('marks undeliverable distances', () => {
    const b = bill(500, 16);
    expect(b.deliverable).toBe(false);
    expect(b.blockedMessage).toMatch(/15 km/);
    expect(b.deliveryFee).toBe(0);
  });
});

describe('money helpers', () => {
  it('formats rupees with Indian grouping', () => {
    expect(groupIndian(999)).toBe('999');
    expect(groupIndian(1234567)).toBe('12,34,567');
    expect(formatINR(12345)).toBe('₹12,345');
    expect(formatINR(-50)).toBe('-₹50');
  });
  it('computes commission and rider pay', () => {
    expect(commissionFor(500, 18)).toBe(90);
    expect(riderPayout(2.5)).toBe(35);
  });
});
