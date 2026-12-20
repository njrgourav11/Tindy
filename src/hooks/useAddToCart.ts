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

/** One-tap reorder: refill the cart from a past order and open it. */
export function reorderToCart(orderId: string, openCart: () => void) {
  const run = (replace: boolean) => {
    const s = useStore.getState();
    const r = s.reorder(orderId, replace);
    if (!r.ok) {
      if (r.error === 'DIFFERENT_RESTAURANT') {
        const current = s.catalog?.restaurants.find((x) => x.id === s.cart.restaurantId)?.name ?? 'another restaurant';
        confirm('Start a new cart?', `Your cart has items from ${current}. Replace them with this order?`, 'Replace', () => run(true), 'Keep cart');
      } else {
        s.showToast(r.error, 'error');
      }
      return;
    }
    s.showToast(
      r.skipped.length ? `Added ${r.added} item${r.added > 1 ? 's' : ''}. Sold out now: ${r.skipped.join(', ')}` : 'Added to your cart',
      r.skipped.length ? 'info' : 'success',
    );
    openCart();
  };
  run(false);
}
