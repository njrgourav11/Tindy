import { confirm } from '@/lib/confirm';
import { useStore } from '@/store/useStore';

/** Add a dish, asking before replacing a cart from another restaurant. */
export function addDishToCart(restaurantId: string, dishId: string) {
  const s = useStore.getState();
  const r = s.addToCart(restaurantId, dishId);
  if (r.ok) return;
  if (r.error !== 'DIFFERENT_RESTAURANT') {
    s.showToast(r.error, 'error');
    return;
  }
  const current = s.catalog?.restaurants.find((x) => x.id === s.cart.restaurantId)?.name ?? 'another restaurant';
  confirm('Start a new cart?', `Your cart has items from ${current}. Replace them with this item?`, 'Replace', () =>
    useStore.getState().replaceCartWith(restaurantId, dishId), 'Keep cart');
}
