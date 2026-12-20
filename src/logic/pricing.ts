/**
 * Pricing rules. Pure functions only: no store, no React.
 */
import { maxRedeemable } from './rewards';
import type { Coupon } from './types';

export interface Slab {
  /** Upper bound in km (inclusive). Lower bound is the previous slab's maxKm. */
  maxKm: number;
  fee: number;
  minOrder: number;
  etaMin: number;
  etaMax: number;
}

export interface PricingSettings {
  slabs: Slab[];
  /** Admin-set maximum delivery radius in km. Never above HARD_MAX_KM. */
  maxRadiusKm: number;
  /** When on, orders beyond PAUSE_THRESHOLD_KM are paused. */
  pauseBeyond6Km: boolean;
  /** Cash on delivery allowed up to this distance. */
  cashMaxKm: number;
  /** Platform commission charged to restaurants, percent of item total. */
  commissionPct: number;
  /** Sample GST rate shown on bills. */
  gstRate: number;
}

export const HARD_MAX_KM = 15;
export const PAUSE_THRESHOLD_KM = 6;

export const DEFAULT_SLABS: Slab[] = [
  { maxKm: 3, fee: 25, minOrder: 99, etaMin: 25, etaMax: 30 },
  { maxKm: 6, fee: 40, minOrder: 149, etaMin: 30, etaMax: 40 },
  { maxKm: 10, fee: 65, minOrder: 249, etaMin: 40, etaMax: 50 },
  { maxKm: 15, fee: 100, minOrder: 399, etaMin: 50, etaMax: 60 },
];

export const DEFAULT_SETTINGS: PricingSettings = {
  slabs: DEFAULT_SLABS,
  maxRadiusKm: 15,
  pauseBeyond6Km: false,
  cashMaxKm: 6,
  commissionPct: 18,
  gstRate: 0.05,
};

export type DeliveryCheck =
  | { ok: true; slab: Slab; slabIndex: number }
  | { ok: false; reason: 'TOO_FAR' | 'OUTSIDE_RADIUS' | 'PAUSED'; message: string };

export function slabLabel(settings: PricingSettings, index: number): string {
  const slab = settings.slabs[index];
  if (!slab) return '';
  const from = index === 0 ? 0 : settings.slabs[index - 1]!.maxKm;
  return `${from}–${slab.maxKm} km`;
}

/** Can we deliver this distance, and at what slab? */
export function checkDelivery(distanceKm: number, settings: PricingSettings): DeliveryCheck {
  const d = Number.isFinite(distanceKm) && distanceKm >= 0 ? distanceKm : Infinity;
  if (d > HARD_MAX_KM) {
    return { ok: false, reason: 'TOO_FAR', message: `We don't deliver beyond ${HARD_MAX_KM} km yet` };
  }
  const radius = Math.min(settings.maxRadiusKm, HARD_MAX_KM);
  if (d > radius) {
    return { ok: false, reason: 'OUTSIDE_RADIUS', message: `Outside the ${radius} km delivery area` };
  }
  if (settings.pauseBeyond6Km && d > PAUSE_THRESHOLD_KM) {
    return { ok: false, reason: 'PAUSED', message: `Orders beyond ${PAUSE_THRESHOLD_KM} km are paused right now` };
  }
  const slabIndex = settings.slabs.findIndex((s) => d <= s.maxKm);
  const slab = settings.slabs[slabIndex];
  if (!slab) {
    return { ok: false, reason: 'TOO_FAR', message: `We don't deliver beyond ${HARD_MAX_KM} km yet` };
  }
  return { ok: true, slab, slabIndex };
}

export function isCashAllowed(distanceKm: number, settings: PricingSettings): boolean {
  return distanceKm <= settings.cashMaxKm;
}

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number; freeDelivery: boolean }
  | { ok: false; error: string };

export function evaluateCoupon(code: string, subtotal: number, coupons: Coupon[]): CouponResult {
  const wanted = code.trim().toUpperCase();
  const coupon = coupons.find((c) => c.code === wanted);
  if (!coupon) return { ok: false, error: 'This code is not valid' };
  if (subtotal < coupon.minSubtotal) {
    return { ok: false, error: `Add ₹${coupon.minSubtotal - subtotal} more to use ${coupon.code}` };
  }
  if (coupon.kind === 'FLAT') {
    return { ok: true, coupon, discount: Math.min(coupon.amount, subtotal), freeDelivery: false };
  }
  return { ok: true, coupon, discount: 0, freeDelivery: true };
}

export interface BillInput {
  subtotal: number;
  distanceKm: number;
  couponCode: string | null;
  coupons: Coupon[];
  settings: PricingSettings;
  /** Points balance the customer chose to spend (0 or absent = none). Capped by the rules in rewards.ts. */
  pointsBalance?: number;
}

export interface Bill {
  subtotal: number;
  deliveryFee: number; // charged
  deliveryFeeBase: number; // before coupon
  discount: number;
  /** Points spent on this order (1 point = ₹1). */
  pointsUsed: number;
  gst: number;
  gstRate: number;
  total: number;
  minOrder: number;
  shortBy: number; // rupees needed to reach minimum, 0 if met
  deliverable: boolean;
  blockedMessage: string | null;
  slabIndex: number;
  etaMin: number;
  etaMax: number;
  cashAllowed: boolean;
  couponCode: string | null;
  couponError: string | null;
}

/** Full bill for a cart at a distance. Never throws. */
export function computeBill(input: BillInput): Bill {
  const subtotal = Math.max(0, Math.round(input.subtotal));
  const check = checkDelivery(input.distanceKm, input.settings);
  const slab = check.ok ? check.slab : null;
  const deliveryFeeBase = slab ? slab.fee : 0;

  let discount = 0;
  let freeDelivery = false;
  let couponCode: string | null = null;
  let couponError: string | null = null;
  if (input.couponCode) {
    const r = evaluateCoupon(input.couponCode, subtotal, input.coupons);
    if (r.ok) {
      discount = r.discount;
      freeDelivery = r.freeDelivery;
      couponCode = r.coupon.code;
    } else {
      couponError = r.error;
    }
  }

  const deliveryFee = freeDelivery ? 0 : deliveryFeeBase;
  const afterCoupon = Math.max(0, subtotal - discount);
  const pointsUsed = maxRedeemable(input.pointsBalance ?? 0, afterCoupon);
  const taxable = afterCoupon - pointsUsed;
  const gst = Math.round(taxable * input.settings.gstRate);
  const total = taxable + deliveryFee + gst;
  const minOrder = slab ? slab.minOrder : 0;

  return {
    subtotal,
    deliveryFee,
    deliveryFeeBase,
    discount,
    pointsUsed,
    gst,
    gstRate: input.settings.gstRate,
    total,
    minOrder,
    shortBy: Math.max(0, minOrder - subtotal),
    deliverable: check.ok,
    blockedMessage: check.ok ? null : check.message,
    slabIndex: check.ok ? check.slabIndex : -1,
    etaMin: slab ? slab.etaMin : 0,
    etaMax: slab ? slab.etaMax : 0,
    cashAllowed: isCashAllowed(input.distanceKm, input.settings),
    couponCode,
    couponError,
  };
}

/** Platform commission on an order's item total. */
export function commissionFor(subtotal: number, commissionPct: number): number {
  return Math.round((subtotal * commissionPct) / 100);
}

/** What the rider earns for one delivery (mock rule: ₹20 base + ₹6/km). */
export function riderPayout(distanceKm: number): number {
  return 20 + Math.round(distanceKm * 6);
}

export function formatINR(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}₹${groupIndian(Math.abs(Math.round(n)))}`;
}

/** 1234567 -> "12,34,567" (Indian digit grouping, no Intl needed). */
export function groupIndian(n: number): string {
  const s = String(Math.trunc(n));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}
