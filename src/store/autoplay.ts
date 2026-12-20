/**
 * Auto-play: drives one order through every role, switching screens as it
 * goes. Uses the same store actions a person would trigger.
 */
import { router } from 'expo-router';
import { goRole } from '@/navigation';
import { describeRestaurant } from './selectors';
import { allAddresses, useStore, type ActionResult } from './useStore';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
class Cancelled extends Error {}
let token = 0;

export function stopAutoplay() {
  token += 1;
  useStore.getState().setAutoplay({ running: false, caption: null });
}

export async function runAutoplay() {
  const my = ++token;
  const S = useStore.getState;
  const guard = () => {
    if (my !== token) throw new Cancelled();
  };
  const step = async (caption: string, action: (() => void) | null, waitMs = 2400) => {
    guard();
    S().setAutoplay({ running: true, caption });
    action?.();
    await sleep(waitMs);
    guard();
  };
  const must = (r: ActionResult) => {
    if (!r.ok) throw new Error(r.error);
  };

  try {
    S().setSwitcherOpen(false);
    const cat = S().catalog;
    if (!cat) throw new Error('Still loading');
    if (!S().session.loggedIn) S().login('9876543210');
    if (!S().ridersOnline[S().currentRiderId]) S().setRiderOnline(S().currentRiderId, true);

    // Pick an open, deliverable restaurant (prefer the biryani place).
    const list = allAddresses(cat, S().customAddresses);
    const address = list.find((a) => a.id === S().addressId) ?? list[0];
    const views = cat.restaurants.map((r) => describeRestaurant(r, address, S().settings, !!S().closed[r.id]));
    const pick = views.find((v) => v.restaurant.id === 'silk-city-biryani' && v.orderable) ?? views.find((v) => v.orderable);
    if (!pick || !pick.check.ok) throw new Error('No restaurant can deliver right now. Check Admin settings.');
    const rid = pick.restaurant.id;
    const menu = cat.dishes.filter((d) => d.restaurantId === rid && !S().outOfStock[d.id]).sort((a, b) => b.price - a.price);
    if (menu.length === 0) throw new Error(`${pick.restaurant.name} has nothing in stock`);
    const target = Math.max(pick.check.slab.minOrder, 320);

    await step('Customer opens a restaurant', () => {
      goRole('customer');
    }, 700);
    await step('Customer opens a restaurant', () => router.push(`/customer/restaurant/${rid}`), 1800);
    await step('Adds dishes to the cart', () => {
      S().clearCart();
      let total = 0;
      let i = 0;
      while (total < target && i < 12) {
        const d = menu[i % Math.min(2, menu.length)]!;
        must(S().addToCart(rid, d.id));
        total += d.price;
        i += 1;
      }
    }, 2000);
    await step('Checks out with coupon TINDY50', () => {
      router.push('/customer/cart');
      S().applyCoupon('TINDY50');
    }, 2600);

    let orderId = '';
    await step('Pays by UPI (mock payment)', () => {
      const r = S().placeOrder('UPI');
      if (!r.ok) throw new Error(r.error);
      orderId = r.orderId;
      router.replace(`/customer/track/${orderId}`);
    }, 2600);

    await step('Restaurant gets a new-order alert', () => goRole('restaurant'), 3000);
    await step('Restaurant accepts: ready in 15 min', () => must(S().restaurantAccept(orderId, 15)), 2200);

    await step('Admin sees the order live', () => goRole('admin'), 2600);
    let order = S().orders.find((o) => o.id === orderId);
    if (order && order.riderStatus === 'UNASSIGNED') {
      await step('Admin assigns a rider', () => must(S().adminAssign(orderId, S().currentRiderId)), 1800);
    }
    order = S().orders.find((o) => o.id === orderId);
    if (order?.riderId && order.riderId !== S().currentRiderId) S().setCurrentRider(order.riderId);

    await step('Rider gets the delivery offer', () => goRole('rider'), 2600);
    await step('Rider accepts', () => must(S().riderAcceptOffer(orderId)), 2200);
    await step('Kitchen marks the food ready', () => {
      goRole('restaurant');
    }, 1200);
    await step('Kitchen marks the food ready', () => must(S().restaurantReady(orderId)), 2000);
    await step('Rider picks up the order', () => {
      goRole('rider');
    }, 1200);
    await step('Rider picks up the order', () => must(S().riderPickUp(orderId)), 4500);
    await step('Customer watches the rider live', () => {
      goRole('customer');
    }, 500);
    await step('Customer watches the rider live', () => router.push(`/customer/track/${orderId}`), 5500);
    await step('Rider enters the code from the customer\u2019s screen', () => goRole('rider'), 2400);
    const code = S().orders.find((o) => o.id === orderId)?.deliveryCode ?? '';
    await step('Delivered!', () => must(S().riderDeliver(orderId, code)), 2000);
    await step('Delivered!', () => {
      goRole('customer');
    }, 500);
    await step('Customer can now rate the order', () => router.push(`/customer/track/${orderId}`), 2600);
    S().showToast('Auto-play finished', 'success');
  } catch (e) {
    if (!(e instanceof Cancelled)) {
      S().showToast(e instanceof Error ? `Auto-play stopped: ${e.message}` : 'Auto-play stopped', 'error');
    }
  } finally {
    if (my === token) S().setAutoplay({ running: false, caption: null });
  }
}
