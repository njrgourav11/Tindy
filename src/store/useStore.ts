/**
 * One shared store for all four roles. An action in one role is visible in
 * the others immediately because every screen reads from here.
 *
 * Order and pricing rules are pure functions in src/logic; this file only
 * wires them to state, persistence and side effects (auto-dispatch).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { roadDistanceKm } from '@/logic/geo';
import {
  acceptOrder, cancelOrder, deliver, makeDeliveryCode, markReady, offerToRider, pickUp, rateOrder,
  rejectOrder, riderAccept, riderDecline, type Order, type PaymentMethod, type PrepMinutes, type Result,
} from '@/logic/orders';
import {
  DEFAULT_SETTINGS, HARD_MAX_KM, commissionFor, computeBill, riderPayout, type PricingSettings,
} from '@/logic/pricing';
import type { Catalog } from '@/logic/types';

export type Role = 'customer' | 'restaurant' | 'rider' | 'admin';
export type ToastTone = 'info' | 'success' | 'error';

interface Persisted {
  role: Role;
  session: { loggedIn: boolean; phone: string | null; name: string };
  cart: { restaurantId: string | null; items: Record<string, number>; coupon: string | null };
  addressId: string;
  vegOnly: boolean;
  orders: Order[];
  closed: Record<string, boolean>; // restaurantId -> closed
  outOfStock: Record<string, boolean>; // dishId -> sold out
  settings: PricingSettings;
  ridersOnline: Record<string, boolean>;
  currentRiderId: string;
  restaurantViewId: string;
  alertedOrderIds: string[];
  seq: number;
}

interface Runtime {
  catalog: Catalog | null;
  hydrated: boolean;
  toast: { id: number; text: string; tone: ToastTone } | null;
  switcherOpen: boolean;
  autoplay: { running: boolean; caption: string | null };
}

export type ActionResult = { ok: true } | { ok: false; error: string };
export type PlaceResult = { ok: true; orderId: string } | { ok: false; error: string };

interface Actions {
  setCatalog(c: Catalog): void;
  setRole(r: Role): void;
  showToast(text: string, tone?: ToastTone): void;
  hideToast(): void;
  setSwitcherOpen(open: boolean): void;
  setAutoplay(a: Partial<Runtime['autoplay']>): void;

  login(phone: string): void;
  logout(): void;

  addToCart(restaurantId: string, dishId: string): ActionResult;
  setQty(dishId: string, qty: number): void;
  clearCart(): void;
  replaceCartWith(restaurantId: string, dishId: string): void;
  applyCoupon(code: string | null): void;
  setAddress(id: string): void;
  setVegOnly(v: boolean): void;

  placeOrder(payment: PaymentMethod): PlaceResult;
  cancel(orderId: string): ActionResult;
  rate(orderId: string, stars: number, tags: string[], comment: string): ActionResult;

  restaurantAccept(orderId: string, prep: PrepMinutes): ActionResult;
  restaurantReject(orderId: string, reason: string): ActionResult;
  restaurantReady(orderId: string): ActionResult;
  acknowledgeAlert(orderId: string): void;
  setRestaurantView(id: string): void;
  setStock(dishId: string, inStock: boolean): void;
  setClosed(restaurantId: string, closed: boolean): void;

  setRiderOnline(riderId: string, online: boolean): void;
  setCurrentRider(riderId: string): void;
  riderAcceptOffer(orderId: string): ActionResult;
  riderDeclineOffer(orderId: string): ActionResult;
  riderPickUp(orderId: string): ActionResult;
  riderDeliver(orderId: string, code: string): ActionResult;

  adminAssign(orderId: string, riderId: string): ActionResult;
  updateSettings(patch: Partial<PricingSettings>): void;
  setSlab(index: number, patch: { fee?: number; minOrder?: number }): void;

  resetDemo(): void;
}

export type State = Persisted & Runtime & Actions;

const initialPersisted = (): Persisted => ({
  role: 'customer',
  session: { loggedIn: false, phone: null, name: 'Ananya' },
  cart: { restaurantId: null, items: {}, coupon: null },
  addressId: 'home',
  vegOnly: false,
  orders: [],
  closed: {},
  outOfStock: {},
  settings: { ...DEFAULT_SETTINGS, slabs: DEFAULT_SETTINGS.slabs.map((s) => ({ ...s })) },
  ridersOnline: { 'rider-ramesh': true, 'rider-priya': true, 'rider-sunil': false },
  currentRiderId: 'rider-ramesh',
  restaurantViewId: 'silk-city-biryani',
  alertedOrderIds: [],
  seq: 0,
});

const PERSIST_KEYS = Object.keys(initialPersisted()) as (keyof Persisted)[];
let toastSeq = 0;

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Apply a pure order transition and save it. Returns an error or ok. */
      const update = (orderId: string, fn: (o: Order) => Result): ActionResult => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: 'Order not found' };
        const r = fn(order);
        if (!r.ok) return r;
        set({ orders: get().orders.map((o) => (o.id === orderId ? r.order : o)) });
        return { ok: true };
      };

      const riderName = (id: string) => get().catalog?.riders.find((r) => r.id === id)?.name ?? 'Rider';

      /** Offer to the best online rider who hasn't declined. Current rider first. */
      const autoDispatch = (orderId: string) => {
        const s = get();
        const order = s.orders.find((o) => o.id === orderId);
        if (!order || order.riderStatus !== 'UNASSIGNED') return;
        const riders = s.catalog?.riders ?? [];
        const ordered = [...riders].sort((a, b) =>
          a.id === s.currentRiderId ? -1 : b.id === s.currentRiderId ? 1 : 0,
        );
        const pick = ordered.find((r) => s.ridersOnline[r.id] && !order.declinedBy.includes(r.id));
        if (pick) update(orderId, (o) => offerToRider(o, pick.id, Date.now(), pick.name));
      };

      return {
        ...initialPersisted(),
        catalog: null,
        hydrated: false,
        toast: null,
        switcherOpen: false,
        autoplay: { running: false, caption: null },

        setCatalog: (catalog) => set({ catalog }),
        setRole: (role) => set({ role }),
        showToast: (text, tone = 'info') => set({ toast: { id: ++toastSeq, text, tone } }),
        hideToast: () => set({ toast: null }),
        setSwitcherOpen: (switcherOpen) => set({ switcherOpen }),
        setAutoplay: (a) => set({ autoplay: { ...get().autoplay, ...a } }),

        login: (phone) => set({ session: { ...get().session, loggedIn: true, phone } }),
        logout: () => set({ session: { ...get().session, loggedIn: false, phone: null } }),

        addToCart: (restaurantId, dishId) => {
          const { cart, outOfStock, closed } = get();
          if (closed[restaurantId]) return { ok: false, error: 'This restaurant is closed right now' };
          if (outOfStock[dishId]) return { ok: false, error: 'This item is sold out' };
          if (cart.restaurantId && cart.restaurantId !== restaurantId && Object.keys(cart.items).length > 0) {
            return { ok: false, error: 'DIFFERENT_RESTAURANT' };
          }
          const qty = (cart.items[dishId] ?? 0) + 1;
          if (qty > 20) return { ok: false, error: 'Max 20 of one item' };
          set({ cart: { ...cart, restaurantId, items: { ...cart.items, [dishId]: qty } } });
          return { ok: true };
        },
        setQty: (dishId, qty) => {
          const { cart } = get();
          const items = { ...cart.items };
          if (qty <= 0) delete items[dishId];
          else items[dishId] = Math.min(20, qty);
          const empty = Object.keys(items).length === 0;
          set({ cart: { restaurantId: empty ? null : cart.restaurantId, items, coupon: empty ? null : cart.coupon } });
        },
        clearCart: () => set({ cart: { restaurantId: null, items: {}, coupon: null } }),
        replaceCartWith: (restaurantId, dishId) =>
          set({ cart: { restaurantId, items: { [dishId]: 1 }, coupon: null } }),
        applyCoupon: (code) => set({ cart: { ...get().cart, coupon: code ? code.trim().toUpperCase() : null } }),
        setAddress: (addressId) => set({ addressId }),
        setVegOnly: (vegOnly) => set({ vegOnly }),

        placeOrder: (payment) => {
          const s = get();
          const cat = s.catalog;
          if (!cat) return { ok: false, error: 'Still loading, try again' };
          const restaurant = cat.restaurants.find((r) => r.id === s.cart.restaurantId);
          const address = cat.addresses.find((a) => a.id === s.addressId);
          if (!restaurant || !address) return { ok: false, error: 'Your cart is empty' };
          if (s.closed[restaurant.id]) return { ok: false, error: `${restaurant.name} just closed` };

          const items = Object.entries(s.cart.items).flatMap(([dishId, qty]) => {
            const dish = cat.dishes.find((x) => x.id === dishId);
            return dish && qty > 0 ? [{ dishId, name: dish.name, price: dish.price, qty, veg: dish.veg }] : [];
          });
          if (items.length === 0) return { ok: false, error: 'Your cart is empty' };
          const soldOut = items.find((i) => s.outOfStock[i.dishId]);
          if (soldOut) return { ok: false, error: `${soldOut.name} just sold out. Remove it to continue.` };

          const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
          const distanceKm = roadDistanceKm(restaurant.location, address.location);
          const bill = computeBill({ subtotal, distanceKm, couponCode: s.cart.coupon, coupons: cat.coupons, settings: s.settings });
          if (!bill.deliverable) return { ok: false, error: bill.blockedMessage ?? 'Not deliverable' };
          if (bill.shortBy > 0) return { ok: false, error: `Add ₹${bill.shortBy} more to place this order` };
          if (payment === 'CASH' && !bill.cashAllowed) {
            return { ok: false, error: `Cash is available up to ${s.settings.cashMaxKm} km` };
          }

          const seq = s.seq + 1;
          const now = Date.now();
          const order: Order = {
            id: `o-${now}-${seq}`,
            number: `TND-${1040 + seq}`,
            createdAt: now,
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            items,
            addressId: address.id,
            addressLabel: address.label,
            addressLine: address.line,
            distanceKm,
            bill,
            payment,
            status: 'PLACED',
            riderStatus: 'UNASSIGNED',
            riderId: null,
            declinedBy: [],
            prepMinutes: null,
            acceptedAt: null,
            readyAt: null,
            pickedUpAt: null,
            deliveredAt: null,
            deliveryCode: makeDeliveryCode(),
            cashToCollect: payment === 'CASH' ? bill.total : 0,
            riderPay: riderPayout(distanceKm),
            commission: commissionFor(bill.subtotal, s.settings.commissionPct),
            rejectReason: null,
            rating: null,
            timeline: [{ at: now, label: payment === 'CASH' ? 'Order placed · Cash on delivery' : 'Order placed · Payment successful' }],
          };
          set({
            seq,
            orders: [order, ...s.orders],
            cart: { restaurantId: null, items: {}, coupon: null },
            restaurantViewId: restaurant.id,
          });
          return { ok: true, orderId: order.id };
        },
        cancel: (orderId) => update(orderId, (o) => cancelOrder(o, Date.now())),
        rate: (orderId, stars, tags, comment) => update(orderId, (o) => rateOrder(o, stars, tags, comment)),

        restaurantAccept: (orderId, prep) => {
          const r = update(orderId, (o) => acceptOrder(o, prep, Date.now()));
          if (r.ok) {
            get().acknowledgeAlert(orderId);
            autoDispatch(orderId);
          }
          return r;
        },
        restaurantReject: (orderId, reason) => {
          const r = update(orderId, (o) => rejectOrder(o, reason, Date.now()));
          if (r.ok) get().acknowledgeAlert(orderId);
          return r;
        },
        restaurantReady: (orderId) => {
          const r = update(orderId, (o) => markReady(o, Date.now()));
          if (r.ok) autoDispatch(orderId);
          return r;
        },
        acknowledgeAlert: (orderId) => {
          const ids = get().alertedOrderIds;
          if (!ids.includes(orderId)) set({ alertedOrderIds: [...ids, orderId].slice(-100) });
        },
        setRestaurantView: (restaurantViewId) => set({ restaurantViewId }),
        setStock: (dishId, inStock) => {
          const outOfStock = { ...get().outOfStock };
          if (inStock) delete outOfStock[dishId];
          else outOfStock[dishId] = true;
          set({ outOfStock });
        },
        setClosed: (restaurantId, isClosed) => {
          const closed = { ...get().closed };
          if (isClosed) closed[restaurantId] = true;
          else delete closed[restaurantId];
          set({ closed });
        },

        setRiderOnline: (riderId, online) => {
          set({ ridersOnline: { ...get().ridersOnline, [riderId]: online } });
          if (online) {
            // Pick up any waiting orders.
            get().orders.filter((o) => o.riderStatus === 'UNASSIGNED' && (o.status === 'PREPARING' || o.status === 'READY'))
              .forEach((o) => autoDispatch(o.id));
          }
        },
        setCurrentRider: (currentRiderId) => set({ currentRiderId }),
        riderAcceptOffer: (orderId) => {
          const id = get().currentRiderId;
          return update(orderId, (o) => riderAccept(o, id, Date.now(), riderName(id)));
        },
        riderDeclineOffer: (orderId) => {
          const id = get().currentRiderId;
          const r = update(orderId, (o) => riderDecline(o, id, Date.now(), riderName(id)));
          if (r.ok) autoDispatch(orderId);
          return r;
        },
        riderPickUp: (orderId) => {
          const id = get().currentRiderId;
          return update(orderId, (o) => pickUp(o, id, Date.now()));
        },
        riderDeliver: (orderId, code) => {
          const id = get().currentRiderId;
          return update(orderId, (o) => deliver(o, id, code, Date.now()));
        },

        adminAssign: (orderId, riderId) => {
          if (!get().ridersOnline[riderId]) return { ok: false, error: `${riderName(riderId)} is offline` };
          return update(orderId, (o) => offerToRider(o, riderId, Date.now(), riderName(riderId)));
        },
        updateSettings: (patch) => {
          const next = { ...get().settings, ...patch };
          next.maxRadiusKm = Math.max(1, Math.min(HARD_MAX_KM, next.maxRadiusKm));
          next.commissionPct = Math.max(0, Math.min(50, next.commissionPct));
          set({ settings: next });
        },
        setSlab: (index, patch) => {
          const slabs = get().settings.slabs.map((s, i) =>
            i === index
              ? {
                  ...s,
                  fee: Math.max(0, Math.min(500, patch.fee ?? s.fee)),
                  minOrder: Math.max(0, Math.min(2000, patch.minOrder ?? s.minOrder)),
                }
              : s,
          );
          set({ settings: { ...get().settings, slabs } });
        },

        resetDemo: () =>
          set({
            ...initialPersisted(),
            toast: null,
            switcherOpen: false,
            autoplay: { running: false, caption: null },
          }),
      };
    },
    {
      name: 'tindy-demo',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => Object.fromEntries(PERSIST_KEYS.map((k) => [k, s[k]])) as unknown as Persisted,
      // Any stored shape from an older build is thrown away rather than risk a crash.
      migrate: () => initialPersisted() as unknown as State,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Persisted>;
        const base = initialPersisted();
        const safe: Partial<Persisted> = {};
        for (const k of PERSIST_KEYS) {
          const v = p[k];
          if (v !== undefined && v !== null && typeof v === typeof base[k] && Array.isArray(v) === Array.isArray(base[k])) {
            (safe as Record<string, unknown>)[k] = v;
          }
        }
        if (safe.settings && (!Array.isArray(safe.settings.slabs) || safe.settings.slabs.length !== 4)) {
          safe.settings = base.settings;
        }
        return { ...current, ...safe };
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Fire-and-forget helper for components: shows the error as a toast. */
export function toastIfError(r: ActionResult | PlaceResult): boolean {
  if (!r.ok) {
    useStore.getState().showToast(r.error, 'error');
    return false;
  }
  return true;
}
