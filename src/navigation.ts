import { router, type Href } from 'expo-router';
import { useStore, type Role } from '@/store/useStore';

export function roleHome(role: Role): Href {
  switch (role) {
    case 'customer':
      return useStore.getState().session.loggedIn ? '/customer/home' : '/customer/login';
    case 'restaurant':
      return '/restaurant';
    case 'rider':
      return '/rider';
    case 'admin':
      return '/admin';
  }
}

/** Switch the whole app to another role. */
export function goRole(role: Role) {
  const s = useStore.getState();
  s.setRole(role);
  s.setSwitcherOpen(false);
  router.replace(roleHome(role));
}

export const ROLE_META: Record<Role, { label: string; blurb: string }> = {
  customer: { label: 'Customer', blurb: 'Browse, order, pay and track' },
  restaurant: { label: 'Restaurant', blurb: 'Accept orders, stock, sales' },
  rider: { label: 'Rider', blurb: 'Offers, pickup, delivery code' },
  admin: { label: 'Admin', blurb: 'Live orders, fees, riders' },
};
