/**
 * Tindy points. Pure functions only.
 *
 * - 1 point = ₹1 off.
 * - You earn 5% of the item total (after coupon) as points when an order is delivered.
 * - You can pay up to 20% of the item total (after coupon) with points.
 * - A friend who joins with your code and orders earns you REFERRAL_BONUS points.
 */

export const EARN_RATE = 0.05;
export const MAX_REDEEM_SHARE = 0.2;
export const WELCOME_POINTS = 50;
export const REFERRAL_BONUS = 100;

/** Points earned on a delivered order with this item total (after coupon). */
export function pointsEarned(itemTotalAfterCoupon: number): number {
  if (!Number.isFinite(itemTotalAfterCoupon) || itemTotalAfterCoupon <= 0) return 0;
  return Math.floor(itemTotalAfterCoupon * EARN_RATE);
}

/** Most points usable on an order: limited by balance and by 20% of the item total. */
export function maxRedeemable(balance: number, itemTotalAfterCoupon: number): number {
  const bal = Number.isFinite(balance) ? Math.max(0, Math.floor(balance)) : 0;
  const cap = Number.isFinite(itemTotalAfterCoupon) ? Math.floor(Math.max(0, itemTotalAfterCoupon) * MAX_REDEEM_SHARE) : 0;
  return Math.min(bal, cap);
}

/** A friendly, stable referral code from a name and phone. */
export function referralCode(name: string, phone: string | null): string {
  const letters = name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 6) || 'TINDY';
  const digits = (phone ?? '').replace(/\D/g, '').slice(-3).padStart(3, '0');
  return `${letters}${digits}`;
}
