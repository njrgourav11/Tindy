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
import { WELCOME_POINTS, pointsEarned } from '@/logic/rewards';
import type { Address, AddressKind, Catalog, Point } from '@/logic/types';

export type Role = 'customer' | 'restaurant' | 'rider' | 'admin';

/** A push-style alert for the customer about one of their orders. */
export interface CustomerNotice {
  id: string;
  orderId: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
}

export interface PointsEntry {
  id: string;
  at: number;
  label: string;
  delta: number;
}

export interface AddressInput {
  kind: AddressKind;
  label: string;
  line: string;
  landmark: string;
  location: Point;
}

/** Built-in sample addresses plus the customer's own. */
export function allAddresses(cat: Catalog | null, custom: Address[]): Address[] {
  return [...(cat?.addresses ?? []), ...custom];
}
export type ToastTone = 'info' | 'success' | 'error';

interface Persisted {
  role: Role;
  session: { loggedIn: boolean; phone: string | null; name: string };
  cart: { restaurantId: string | null; items: Record<string, number>; coupon: string | null; usePoints: boolean };
  addressId: string;
  customAddresses: Address[];
  points: number;
  pointsLog: PointsEntry[];
  recentSearches: string[];
  notifications: CustomerNotice[];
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
  setName(name: string): ActionResult;

  addToCart(restaurantId: string, dishId: string): ActionResult;
  setQty(dishId: string, qty: number): void;
  clearCart(): void;
  replaceCartWith(restaurantId: string, dishId: string): void;
  applyCoupon(code: string | null): void;
  setUsePoints(v: boolean): void;
  setAddress(id: string): void;
  addAddress(a: AddressInput): { ok: true; id: string } | { ok: false; error: string };
  updateAddress(id: string, a: AddressInput): ActionResult;
  deleteAddress(id: string): ActionResult;
  setVegOnly(v: boolean): void;
  addRecentSearch(q: string): void;
  clearRecentSearches(): void;
  markNoticesRead(ids?: string[]): void;
  reorder(orderId: string, replace: boolean): { ok: true; added: number; skipped: string[] } | { ok: false; error: string };

  placeOrder(payment: PaymentMethod, bank?: string | null): PlaceResult;
  cancel(orderId: string): ActionResult;
  rate(orderId: string, stars: number, riderStars: number | null, tags: string[], comment: string): ActionResult;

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
  cart: { restaurantId: null, items: {}, coupon: null, usePoints: false },
  addressId: 'home',
  customAddresses: [],
  points: WELCOME_POINTS,
  pointsLog: [{ id: 'welcome', at: 0, label: 'Welcome bonus', delta: WELCOME_POINTS }],
  recentSearches: [],
  notifications: [],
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
const EMPTY_CART: Persisted['cart'] = { restaurantId: null, items: {}, coupon: null, usePoints: false };
let toastSeq = 0;
let idSeq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(++idSeq).toString(36)}`;

/** What the customer should hear about when an order changes. Null = nothing new. */
function noticeFor(prev: Order, next: Order, riderName: string | null): { title: string; body: string } | null {
  if (prev.status !== next.status) {
    switch (next.status) {
      case 'PREPARING':
        return { title: 'Order accepted', body: `${next.restaurantName} is preparing your food${next.prepMinutes ? `, ready in about ${next.prepMinutes} min` : ''}.` };
      case 'READY':
        return { title: 'Food is ready', body: `Packed and waiting for ${riderName ?? 'your rider'}.` };
      case 'PICKED_UP':
        return { title: 'On the way', body: `${riderName ?? 'Your rider'} picked up your order. Keep code ${next.deliveryCode} ready.` };
      case 'DELIVERED':
        return { title: 'Delivered', body: next.pointsEarned > 0 ? `Enjoy your meal! You earned ${next.pointsEarned} points.` : 'Enjoy your meal!' };
      case 'REJECTED':
        return { title: 'Order declined', body: `${next.restaurantName} couldn't take it${next.rejectReason ? `: ${next.rejectReason}` : ''}. Any payment is refunded.` };
      default:
        return null;
    }
  }
  if (prev.riderStatus !== 'ASSIGNED' && next.riderStatus === 'ASSIGNED') {
    return { title: 'Rider assigned', body: `${riderName ?? 'A rider'} will pick up your order from ${next.restaurantName}.` };
  }
  return null;
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Apply a pure order transition and save it. Returns an error or ok. */
      const update = (orderId: string, fn: (o: Order) => Result): ActionResult => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: 'Order not found' };
        const r = fn(order);
        if (!r.ok) return r;
        const rider = r.order.riderId ? get().catalog?.riders.find((x) => x.id === r.order.riderId)?.name ?? null : null;
        const n = noticeFor(order, r.order, rider);
        set({
          orders: get().orders.map((o) => (o.id === orderId ? r.order : o)),
          ...(n ? { notifications: [{ id: uid('n'), orderId, at: Date.now(), read: false, ...n }, ...get().notifications].slice(0, 50) } : {}),
        });
        return { ok: true };
      };

      const riderName = (id: string) => get().catalog?.riders.find((r) => r.id === id)?.name ?? 'Rider';

      const addPoints = (delta: number, label: string) => {
        if (!delta) return;
        set({
          points: Math.max(0, get().points + delta),
          pointsLog: [{ id: uid('p'), at: Date.now(), label, delta }, ...get().pointsLog].slice(0, 100),
        });
      };

      /** Give back points spent on an order that will not be delivered. */
      const refundPoints = (orderId: string) => {
        const o = get().orders.find((x) => x.id === orderId);
        if (o && o.bill.pointsUsed > 0) addPoints(o.bill.pointsUsed, `Refund for ${o.number}`);
      };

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
        setName: (name) => {
          const clean = name.replace(/\s+/g, ' ').trim().slice(0, 30);
          if (clean.length < 2) return { ok: false, error: 'Enter at least 2 letters' };
          set({ session: { ...get().session, name: clean } });
          return { ok: true };
        },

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
          set({ cart: { ...cart, restaurantId: empty ? null : cart.restaurantId, items, coupon: empty ? null : cart.coupon } });
        },
        clearCart: () => set({ cart: { ...EMPTY_CART } }),
        replaceCartWith: (restaurantId, dishId) =>
          set({ cart: { ...EMPTY_CART, restaurantId, items: { [dishId]: 1 } } }),
        applyCoupon: (code) => set({ cart: { ...get().cart, coupon: code ? code.trim().toUpperCase() : null } }),
        setUsePoints: (usePoints) => set({ cart: { ...get().cart, usePoints } }),
        setAddress: (addressId) => {
          if (allAddresses(get().catalog, get().customAddresses).some((a) => a.id === addressId)) set({ addressId });
        },
        addAddress: (a) => {
          const err = addressError(a);
          if (err) return { ok: false, error: err };
          if (get().customAddresses.length >= 10) return { ok: false, error: 'You can save up to 10 addresses' };
          const id = uid('addr');
          set({ customAddresses: [...get().customAddresses, { ...cleanAddress(a), id, custom: true }], addressId: id });
          return { ok: true, id };
        },
        updateAddress: (id, a) => {
          const err = addressError(a);
          if (err) return { ok: false, error: err };
          if (!get().customAddresses.some((x) => x.id === id)) return { ok: false, error: 'Only addresses you added can be edited' };
          set({ customAddresses: get().customAddresses.map((x) => (x.id === id ? { ...cleanAddress(a), id, custom: true } : x)) });
          return { ok: true };
        },
        deleteAddress: (id) => {
          if (!get().customAddresses.some((x) => x.id === id)) return { ok: false, error: 'Only addresses you added can be deleted' };
          const customAddresses = get().customAddresses.filter((x) => x.id !== id);
          set({ customAddresses, addressId: get().addressId === id ? 'home' : get().addressId });
          return { ok: true };
        },
        setVegOnly: (vegOnly) => set({ vegOnly }),
        addRecentSearch: (q) => {
          const term = q.replace(/\s+/g, ' ').trim().slice(0, 40);
          if (term.length < 2) return;
          const rest = get().recentSearches.filter((x) => x.toLowerCase() !== term.toLowerCase());
          set({ recentSearches: [term, ...rest].slice(0, 6) });
        },
        clearRecentSearches: () => set({ recentSearches: [] }),
        markNoticesRead: (ids) => {
          const want = ids ? new Set(ids) : null;
          if (!get().notifications.some((n) => !n.read && (!want || want.has(n.id)))) return;
          set({ notifications: get().notifications.map((n) => (!want || want.has(n.id) ? { ...n, read: true } : n)) });
        },
        reorder: (orderId, replace) => {
          const s = get();
          const order = s.orders.find((o) => o.id === orderId);
          const cat = s.catalog;
          if (!order || !cat) return { ok: false, error: 'Order not found' };
          if (s.closed[order.restaurantId]) return { ok: false, error: `${order.restaurantName} is closed right now` };
          if (!replace && s.cart.restaurantId && s.cart.restaurantId !== order.restaurantId && Object.keys(s.cart.items).length > 0) {
            return { ok: false, error: 'DIFFERENT_RESTAURANT' };
          }
          const items: Record<string, number> = {};
          const skipped: string[] = [];
          for (const i of order.items) {
            const exists = cat.dishes.some((d) => d.id === i.dishId);
            if (!exists || s.outOfStock[i.dishId]) skipped.push(i.name);
            else items[i.dishId] = Math.min(20, i.qty);
          }
          const added = Object.keys(items).length;
          if (added === 0) return { ok: false, error: 'None of these items are available right now' };
          set({ cart: { ...EMPTY_CART, restaurantId: order.restaurantId, items } });
          return { ok: true, added, skipped };
        },

        placeOrder: (payment, bank = null) => {
          const s = get();
          const cat = s.catalog;
          if (!cat) return { ok: false, error: 'Still loading, try again' };
          const restaurant = cat.restaurants.find((r) => r.id === s.cart.restaurantId);
          const address = allAddresses(cat, s.customAddresses).find((a) => a.id === s.addressId);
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
          const bill = computeBill({
            subtotal, distanceKm, couponCode: s.cart.coupon, coupons: cat.coupons, settings: s.settings,
            pointsBalance: s.cart.usePoints ? s.points : 0,
          });
          if (!bill.deliverable) return { ok: false, error: bill.blockedMessage ?? 'Not deliverable' };
          if (bill.shortBy > 0) return { ok: false, error: `Add ₹${bill.shortBy} more to place this order` };
          if (payment === 'CASH' && !bill.cashAllowed) {
            return { ok: false, error: `Cash is available up to ${s.settings.cashMaxKm} km` };
          }
          if (payment === 'NETBANKING' && !bank) return { ok: false, error: 'Choose your bank' };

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
            addressLocation: { ...address.location },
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
            bank: payment === 'NETBANKING' ? bank : null,
            pointsEarned: 0,
            rating: null,
            timeline: [{ at: now, label: payment === 'CASH' ? 'Order placed · Cash on delivery' : 'Order placed · Payment successful' }],
          };
          set({
            seq,
            orders: [order, ...s.orders],
            cart: { ...EMPTY_CART },
            restaurantViewId: restaurant.id,
          });
          if (bill.pointsUsed > 0) addPoints(-bill.pointsUsed, `Used on ${order.number}`);
          return { ok: true, orderId: order.id };
        },
        cancel: (orderId) => {
          const r = update(orderId, (o) => cancelOrder(o, Date.now()));
          if (r.ok) refundPoints(orderId);
          return r;
        },
        rate: (orderId, stars, riderStars, tags, comment) => update(orderId, (o) => rateOrder(o, stars, riderStars, tags, comment)),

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
          if (r.ok) {
            get().acknowledgeAlert(orderId);
            refundPoints(orderId);
          }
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
          const r = update(orderId, (o) => {
            const d = deliver(o, id, code, Date.now());
            return d.ok ? { ok: true, order: { ...d.order, pointsEarned: pointsEarned(o.bill.subtotal - o.bill.discount - o.bill.pointsUsed) } } : d;
          });
          if (r.ok) {
            const o = get().orders.find((x) => x.id === orderId);
            if (o && o.pointsEarned > 0) addPoints(o.pointsEarned, `Earned on ${o.number}`);
          }
          return r;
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
      version: 2,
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
        if (safe.cart) safe.cart = { ...base.cart, ...safe.cart, usePoints: safe.cart.usePoints === true };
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

function addressError(a: AddressInput): string | null {
  if (a.line.trim().length < 5) return 'Enter your house or flat and street';
  if (a.kind === 'other' && a.label.trim().length < 2) return 'Give this address a name';
  if (!Number.isFinite(a.location.x) || !Number.isFinite(a.location.y)) return 'Pick your area';
  return null;
}

function cleanAddress(a: AddressInput): Omit<Address, 'id'> {
  const label = a.kind === 'home' ? 'Home' : a.kind === 'work' ? 'Work' : a.label.trim().slice(0, 20);
  return {
    kind: a.kind,
    label,
    line: a.line.replace(/\s+/g, ' ').trim().slice(0, 80),
    landmark: a.landmark.replace(/\s+/g, ' ').trim().slice(0, 60),
    location: { x: a.location.x, y: a.location.y },
  };
}
