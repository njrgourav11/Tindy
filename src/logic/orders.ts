/**
 * Order state machine. Pure functions: each takes an order and returns a
 * result with the next order, or an error. Nothing here throws.
 */
import type { Bill } from './pricing';
import type { Point } from './types';

export type OrderStatus = 'PLACED' | 'PREPARING' | 'READY' | 'PICKED_UP' | 'DELIVERED' | 'REJECTED' | 'CANCELLED';
export type RiderStatus = 'UNASSIGNED' | 'OFFERED' | 'ASSIGNED';
export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'CASH';

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  UPI: 'UPI',
  CARD: 'card',
  NETBANKING: 'net banking',
  CASH: 'cash',
};
export type PrepMinutes = 15 | 20 | 30;
export const PREP_OPTIONS: PrepMinutes[] = [15, 20, 30];

export const STATUS_FLOW: OrderStatus[] = ['PLACED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['PREPARING', 'REJECTED', 'CANCELLED'],
  PREPARING: ['READY'],
  READY: ['PICKED_UP'],
  PICKED_UP: ['DELIVERED'],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Order placed',
  PREPARING: 'Preparing',
  READY: 'Ready for pickup',
  PICKED_UP: 'On the way',
  DELIVERED: 'Delivered',
  REJECTED: 'Declined by restaurant',
  CANCELLED: 'Cancelled',
};

export interface OrderItem {
  dishId: string;
  name: string;
  price: number;
  qty: number;
  veg: boolean;
}

export interface TimelineEvent {
  at: number;
  label: string;
}

export interface Order {
  id: string;
  number: string; // human friendly, e.g. TND-1042
  createdAt: number;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  addressId: string;
  addressLabel: string;
  addressLine: string;
  /** Where the order goes, frozen at checkout so later address edits don't move it. */
  addressLocation: Point;
  distanceKm: number;
  bill: Bill;
  payment: PaymentMethod;
  status: OrderStatus;
  riderStatus: RiderStatus;
  riderId: string | null; // offered or assigned rider
  declinedBy: string[];
  prepMinutes: PrepMinutes | null;
  acceptedAt: number | null;
  readyAt: number | null;
  pickedUpAt: number | null;
  deliveredAt: number | null;
  deliveryCode: string;
  cashToCollect: number;
  riderPay: number;
  commission: number;
  rejectReason: string | null;
  /** Bank name for net banking, null otherwise. */
  bank: string | null;
  /** Points credited when delivered (0 until then). */
  pointsEarned: number;
  rating: OrderRating | null;
  timeline: TimelineEvent[];
}

export interface OrderRating {
  /** Food, 1-5. */
  stars: number;
  /** Rider, 1-5, or null if the order had no rider rating. */
  riderStars: number | null;
  tags: string[];
  comment: string;
}

export type Result = { ok: true; order: Order } | { ok: false; error: string };

export function isTerminal(s: OrderStatus): boolean {
  return TRANSITIONS[s].length === 0;
}

export function isActive(o: Order): boolean {
  return !isTerminal(o.status);
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

function move(order: Order, to: OrderStatus, now: number, label: string, patch: Partial<Order> = {}): Result {
  if (!canTransition(order.status, to)) {
    return { ok: false, error: `Can't go from ${STATUS_LABEL[order.status]} to ${STATUS_LABEL[to]}` };
  }
  return {
    ok: true,
    order: { ...order, ...patch, status: to, timeline: [...order.timeline, { at: now, label }] },
  };
}

function note(order: Order, now: number, label: string, patch: Partial<Order>): Result {
  return { ok: true, order: { ...order, ...patch, timeline: [...order.timeline, { at: now, label }] } };
}

/** Random 4-digit delivery code (1000-9999). `rand` is injectable for tests. */
export function makeDeliveryCode(rand: () => number = Math.random): string {
  return String(1000 + Math.floor(rand() * 9000));
}

export function acceptOrder(order: Order, prep: PrepMinutes, now: number): Result {
  if (!PREP_OPTIONS.includes(prep)) return { ok: false, error: 'Pick 15, 20 or 30 minutes' };
  return move(order, 'PREPARING', now, `Restaurant accepted · ready in ${prep} min`, { prepMinutes: prep, acceptedAt: now });
}

export function rejectOrder(order: Order, reason: string, now: number): Result {
  return move(order, 'REJECTED', now, `Restaurant declined: ${reason}`, {
    rejectReason: reason,
    riderStatus: 'UNASSIGNED',
    riderId: null,
  });
}

export function cancelOrder(order: Order, now: number): Result {
  return move(order, 'CANCELLED', now, 'Cancelled by customer', { riderStatus: 'UNASSIGNED', riderId: null });
}

export function markReady(order: Order, now: number): Result {
  return move(order, 'READY', now, 'Food is ready for pickup', { readyAt: now });
}

/** Offer the delivery to a rider. Allowed while the food is being prepared or waiting. */
export function offerToRider(order: Order, riderId: string, now: number, riderName = 'rider'): Result {
  if (order.status !== 'PLACED' && order.status !== 'PREPARING' && order.status !== 'READY') {
    return { ok: false, error: 'This order no longer needs a rider' };
  }
  if (order.riderStatus === 'ASSIGNED') return { ok: false, error: 'A rider is already assigned' };
  if (order.riderStatus === 'OFFERED' && order.riderId === riderId) {
    return { ok: false, error: 'Already offered to this rider' };
  }
  return note(order, now, `Delivery offered to ${riderName}`, { riderStatus: 'OFFERED', riderId });
}

export function riderAccept(order: Order, riderId: string, now: number, riderName = 'Rider'): Result {
  if (order.riderStatus !== 'OFFERED' || order.riderId !== riderId) {
    return { ok: false, error: 'This offer is no longer available' };
  }
  if (isTerminal(order.status)) return { ok: false, error: 'This order was closed' };
  return note(order, now, `${riderName} is on the way to the restaurant`, { riderStatus: 'ASSIGNED' });
}

export function riderDecline(order: Order, riderId: string, now: number, riderName = 'Rider'): Result {
  if (order.riderStatus !== 'OFFERED' || order.riderId !== riderId) {
    return { ok: false, error: 'This offer is no longer available' };
  }
  return note(order, now, `${riderName} declined the delivery`, {
    riderStatus: 'UNASSIGNED',
    riderId: null,
    declinedBy: order.declinedBy.includes(riderId) ? order.declinedBy : [...order.declinedBy, riderId],
  });
}

export function pickUp(order: Order, riderId: string, now: number): Result {
  if (order.riderStatus !== 'ASSIGNED' || order.riderId !== riderId) {
    return { ok: false, error: 'You are not assigned to this order' };
  }
  if (order.status !== 'READY') return { ok: false, error: 'Food is not ready yet' };
  return move(order, 'PICKED_UP', now, 'Rider picked up your order', { pickedUpAt: now });
}

/** Completes delivery only with the code shown on the customer's screen. */
export function deliver(order: Order, riderId: string, code: string, now: number): Result {
  if (order.riderStatus !== 'ASSIGNED' || order.riderId !== riderId) {
    return { ok: false, error: 'You are not assigned to this order' };
  }
  if (order.status !== 'PICKED_UP') return { ok: false, error: 'Pick up the order first' };
  if (code.trim() !== order.deliveryCode) return { ok: false, error: 'Wrong code. Ask the customer to check their app.' };
  return move(order, 'DELIVERED', now, 'Delivered. Enjoy your meal!', { deliveredAt: now });
}

const validStars = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;

export function rateOrder(order: Order, stars: number, riderStars: number | null, tags: string[], comment: string): Result {
  if (order.status !== 'DELIVERED') return { ok: false, error: 'You can rate after delivery' };
  if (order.rating) return { ok: false, error: 'You already rated this order' };
  if (!validStars(stars)) return { ok: false, error: 'Rate the food from 1 to 5 stars' };
  if (riderStars !== null && !validStars(riderStars)) return { ok: false, error: 'Rate the rider from 1 to 5 stars' };
  return { ok: true, order: { ...order, rating: { stars, riderStars, tags, comment: comment.trim().slice(0, 300) } } };
}

/** Index of the status in the happy path, for progress UIs. -1 for REJECTED/CANCELLED. */
export function flowIndex(s: OrderStatus): number {
  return STATUS_FLOW.indexOf(s);
}
