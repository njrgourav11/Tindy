import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { roadDistanceKm } from '@/logic/geo';
import { checkDelivery, computeBill, type Bill, type DeliveryCheck } from '@/logic/pricing';
import type { Order } from '@/logic/orders';
import type { Address, Catalog, Dish, Restaurant } from '@/logic/types';
import { allAddresses, useStore } from './useStore';

const EMPTY: Catalog = { restaurants: [], dishes: [], categories: [], addresses: [], riders: [], coupons: [], areas: [] };

export function useCatalog(): Catalog {
  return useStore((s) => s.catalog) ?? EMPTY;
}

/** Sample addresses plus the ones the customer added. */
export function useAddresses(): Address[] {
  const cat = useStore((s) => s.catalog);
  const custom = useStore((s) => s.customAddresses);
  return useMemo(() => allAddresses(cat, custom), [cat, custom]);
}

export function useAddress(): Address | undefined {
  const list = useAddresses();
  const id = useStore((s) => s.addressId);
  return list.find((a) => a.id === id) ?? list[0];
}

export function useUnreadNotices(): number {
  return useStore((s) => s.notifications.filter((n) => !n.read).length);
}

export interface RestaurantView {
  restaurant: Restaurant;
  distanceKm: number;
  check: DeliveryCheck;
  closed: boolean;
  /** Can the customer order right now? */
  orderable: boolean;
  statusText: string | null;
}

export function describeRestaurant(
  restaurant: Restaurant,
  address: Address | undefined,
  settings: ReturnType<typeof useStore.getState>['settings'],
  closed: boolean,
): RestaurantView {
  const distanceKm = address ? roadDistanceKm(restaurant.location, address.location) : 0;
  const check = checkDelivery(distanceKm, settings);
  const orderable = !closed && check.ok;
  const statusText = closed ? 'Closed now' : check.ok ? null : check.message;
  return { restaurant, distanceKm, check, closed, orderable, statusText };
}

/** All restaurants with live distance, fee and open state. Re-computes when admin changes settings. */
export function useRestaurantViews(): RestaurantView[] {
  const cat = useCatalog();
  const address = useAddress();
  const { settings, closed } = useStore(useShallow((s) => ({ settings: s.settings, closed: s.closed })));
  return useMemo(
    () => cat.restaurants.map((r) => describeRestaurant(r, address, settings, !!closed[r.id])),
    [cat.restaurants, address, settings, closed],
  );
}

export function useRestaurantView(id: string | undefined): RestaurantView | undefined {
  return useRestaurantViews().find((v) => v.restaurant.id === id);
}

export function useMenu(restaurantId: string | undefined): Dish[] {
  const cat = useCatalog();
  return useMemo(() => cat.dishes.filter((d) => d.restaurantId === restaurantId), [cat.dishes, restaurantId]);
}

export interface CartLine { dish: Dish; qty: number }
export interface CartSummary {
  view: RestaurantView | undefined;
  lines: CartLine[];
  count: number;
  subtotal: number;
  bill: Bill | null;
}

export function useCart(): CartSummary {
  const cat = useCatalog();
  const cart = useStore((s) => s.cart);
  const settings = useStore((s) => s.settings);
  const points = useStore((s) => s.points);
  const view = useRestaurantView(cart.restaurantId ?? undefined);
  return useMemo(() => {
    const lines: CartLine[] = Object.entries(cart.items).flatMap(([id, qty]) => {
      const dish = cat.dishes.find((d) => d.id === id);
      return dish && qty > 0 ? [{ dish, qty }] : [];
    });
    const count = lines.reduce((t, l) => t + l.qty, 0);
    const subtotal = lines.reduce((t, l) => t + l.qty * l.dish.price, 0);
    const bill = view && count > 0
      ? computeBill({
          subtotal, distanceKm: view.distanceKm, couponCode: cart.coupon, coupons: cat.coupons, settings,
          pointsBalance: cart.usePoints ? points : 0,
        })
      : null;
    return { view, lines, count, subtotal, bill };
  }, [cart, cat, settings, view, points]);
}

export function useOrder(id: string | undefined): Order | undefined {
  return useStore((s) => s.orders.find((o) => o.id === id));
}

export function riderById(cat: Catalog, id: string | null) {
  return id ? cat.riders.find((r) => r.id === id) : undefined;
}
