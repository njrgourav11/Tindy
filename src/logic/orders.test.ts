import { describe, expect, it } from '@jest/globals';
import {
  acceptOrder, cancelOrder, canTransition, deliver, flowIndex, isActive, makeDeliveryCode, markReady,
  offerToRider, pickUp, rateOrder, rejectOrder, riderAccept, riderDecline, type Order, type Result,
} from './orders';
import { DEFAULT_SETTINGS, computeBill } from './pricing';

function baseOrder(): Order {
  return {
    id: 'o1', number: 'TND-1001', createdAt: 0, restaurantId: 'r1', restaurantName: 'Test',
    items: [{ dishId: 'd1', name: 'Biryani', price: 200, qty: 1, veg: false }],
    addressId: 'a1', addressLabel: 'Home', addressLine: 'Street', addressLocation: { x: 0, y: 0 }, distanceKm: 2,
    bill: computeBill({ subtotal: 200, distanceKm: 2, couponCode: null, coupons: [], settings: DEFAULT_SETTINGS }),
    payment: 'UPI', status: 'PLACED', riderStatus: 'UNASSIGNED', riderId: null, declinedBy: [],
    prepMinutes: null, acceptedAt: null, readyAt: null, pickedUpAt: null, deliveredAt: null,
    deliveryCode: '4821', cashToCollect: 0, riderPay: 32, commission: 36, rejectReason: null, bank: null, pointsEarned: 0, rating: null, timeline: [],
  };
}
function ok(r: Result): Order {
  if (!r.ok) throw new Error(`expected ok, got: ${r.error}`);
  return r.order;
}

describe('order status machine', () => {
  it('runs the full happy path to DELIVERED', () => {
    let o = baseOrder();
    o = ok(acceptOrder(o, 15, 1));
    expect(o).toMatchObject({ status: 'PREPARING', prepMinutes: 15, acceptedAt: 1 });
    o = ok(offerToRider(o, 'rider1', 2));
    expect(o.riderStatus).toBe('OFFERED');
    o = ok(riderAccept(o, 'rider1', 3));
    expect(o.riderStatus).toBe('ASSIGNED');
    expect(pickUp(o, 'rider1', 4)).toEqual({ ok: false, error: 'Food is not ready yet' });
    o = ok(markReady(o, 5));
    o = ok(pickUp(o, 'rider1', 6));
    expect(o.status).toBe('PICKED_UP');
    o = ok(deliver(o, 'rider1', '4821', 7));
    expect(o).toMatchObject({ status: 'DELIVERED', deliveredAt: 7 });
    expect(isActive(o)).toBe(false);
    expect(o.timeline.length).toBe(6);
  });

  it('only delivers with the right code', () => {
    let o: Order = { ...baseOrder(), status: 'PICKED_UP' as const, riderStatus: 'ASSIGNED' as const, riderId: 'rider1' };
    expect(deliver(o, 'rider1', '0000', 1)).toMatchObject({ ok: false });
    expect(deliver(o, 'rider2', '4821', 1)).toMatchObject({ ok: false });
    o = ok(deliver(o, 'rider1', ' 4821 ', 1));
    expect(o.status).toBe('DELIVERED');
  });

  it('blocks illegal transitions', () => {
    expect(canTransition('PLACED', 'READY')).toBe(false);
    expect(canTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(markReady(baseOrder(), 1).ok).toBe(false);
    const preparing = ok(acceptOrder(baseOrder(), 20, 1));
    expect(cancelOrder(preparing, 2).ok).toBe(false);
    expect(rejectOrder(preparing, 'busy', 2).ok).toBe(false);
    expect(acceptOrder(baseOrder(), 25 as never, 1).ok).toBe(false);
  });

  it('supports reject and cancel from PLACED', () => {
    const offered = ok(offerToRider(baseOrder(), 'rider1', 0));
    const r = ok(rejectOrder(offered, 'Too busy', 1));
    expect(r).toMatchObject({ status: 'REJECTED', rejectReason: 'Too busy', riderStatus: 'UNASSIGNED', riderId: null });
    expect(ok(cancelOrder(baseOrder(), 1)).status).toBe('CANCELLED');
    expect(flowIndex('CANCELLED')).toBe(-1);
  });
});

describe('rider assignment', () => {
  it('UNASSIGNED -> OFFERED -> UNASSIGNED on decline, then re-offer', () => {
    let o = ok(acceptOrder(baseOrder(), 15, 0));
    o = ok(offerToRider(o, 'rider1', 1));
    expect(riderAccept(o, 'rider2', 2).ok).toBe(false);
    o = ok(riderDecline(o, 'rider1', 2));
    expect(o).toMatchObject({ riderStatus: 'UNASSIGNED', riderId: null, declinedBy: ['rider1'] });
    o = ok(offerToRider(o, 'rider2', 3));
    o = ok(riderAccept(o, 'rider2', 4));
    expect(o).toMatchObject({ riderStatus: 'ASSIGNED', riderId: 'rider2' });
    expect(offerToRider(o, 'rider3', 5)).toEqual({ ok: false, error: 'A rider is already assigned' });
  });

  it('lets admin re-offer to another rider while OFFERED', () => {
    let o = ok(offerToRider(ok(acceptOrder(baseOrder(), 15, 0)), 'rider1', 1));
    o = ok(offerToRider(o, 'rider2', 2));
    expect(o.riderId).toBe('rider2');
    expect(offerToRider(o, 'rider2', 3).ok).toBe(false);
  });

  it('does not offer closed orders', () => {
    const c = ok(cancelOrder(baseOrder(), 1));
    expect(offerToRider(c, 'rider1', 2).ok).toBe(false);
  });
});

describe('rating and codes', () => {
  it('rates delivered orders only', () => {
    expect(rateOrder(baseOrder(), 5, null, [], '').ok).toBe(false);
    const d = { ...baseOrder(), status: 'DELIVERED' as const };
    expect(rateOrder(d, 0, null, [], '').ok).toBe(false);
    expect(ok(rateOrder(d, 4, null, ['Tasty'], ' nice ')).rating).toEqual({ stars: 4, riderStars: null, tags: ['Tasty'], comment: 'nice' });
  });
  it('rates food and rider separately, once', () => {
    const d = { ...baseOrder(), status: 'DELIVERED' as const };
    expect(rateOrder(d, 5, 0, [], '').ok).toBe(false);
    const rated = ok(rateOrder(d, 5, 3, [], ''));
    expect(rated.rating).toEqual({ stars: 5, riderStars: 3, tags: [], comment: '' });
    expect(rateOrder(rated, 4, 4, [], '').ok).toBe(false);
  });
  it('makes 4-digit codes', () => {
    expect(makeDeliveryCode(() => 0)).toBe('1000');
    expect(makeDeliveryCode(() => 0.99999)).toBe('9999');
  });
});
