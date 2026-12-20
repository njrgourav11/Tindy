import { describe, expect, it } from '@jest/globals';
import { DEFAULT_SETTINGS, computeBill } from './pricing';
import { maxRedeemable, pointsEarned, referralCode } from './rewards';

const coupons = [
  { code: 'TINDY50', title: '', description: '', kind: 'FLAT' as const, amount: 50, minSubtotal: 299 },
];

describe('points', () => {
  it('earns 5% of the item total, rounded down', () => {
    expect(pointsEarned(498)).toBe(24);
    expect(pointsEarned(19)).toBe(0);
    expect(pointsEarned(-5)).toBe(0);
    expect(pointsEarned(Number.NaN)).toBe(0);
  });
  it('redeems up to 20% of the item total and never more than the balance', () => {
    expect(maxRedeemable(500, 300)).toBe(60);
    expect(maxRedeemable(40, 300)).toBe(40);
    expect(maxRedeemable(0, 300)).toBe(0);
    expect(maxRedeemable(-10, 300)).toBe(0);
    expect(maxRedeemable(12.9, 300)).toBe(12);
  });
  it('makes a readable referral code', () => {
    expect(referralCode('Ananya', '9876543210')).toBe('ANANYA210');
    expect(referralCode('', null)).toBe('TINDY000');
  });
});

describe('bill with points', () => {
  const base = { distanceKm: 2, coupons, settings: DEFAULT_SETTINGS };
  it('takes points off after the coupon and before GST', () => {
    const b = computeBill({ ...base, subtotal: 400, couponCode: 'TINDY50', pointsBalance: 1000 });
    // after coupon 350, 20% cap = 70 points, taxable 280, GST 14, fee 25
    expect(b.discount).toBe(50);
    expect(b.pointsUsed).toBe(70);
    expect(b.gst).toBe(14);
    expect(b.total).toBe(280 + 14 + 25);
  });
  it('uses no points when none are offered', () => {
    const b = computeBill({ ...base, subtotal: 400, couponCode: null });
    expect(b.pointsUsed).toBe(0);
    expect(b.total).toBe(400 + 20 + 25);
  });
  it('keeps the minimum order check on the item total', () => {
    const b = computeBill({ ...base, subtotal: 100, couponCode: null, pointsBalance: 50 });
    expect(b.pointsUsed).toBe(20);
    expect(b.shortBy).toBe(0);
  });
});
