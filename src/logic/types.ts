/** Domain types shared by data, logic and store. */

export type DishArtKind =
  | 'biryani' | 'thali' | 'curry' | 'fish' | 'prawn' | 'dosa' | 'momo' | 'noodles'
  | 'pizza' | 'burger' | 'roll' | 'chaat' | 'sweet' | 'chhenapoda' | 'lassi' | 'paneer' | 'kebab' | 'rice';

export interface Point { x: number; y: number } // km on a local city grid

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  area: string;
  rating: number;
  ratingCount: string;
  priceForTwo: number;
  pureVeg: boolean;
  categories: string[]; // category ids
  art: DishArtKind;
  tint: string; // card background tint
  location: Point;
  promoted?: boolean;
  /** Opening hours, 24h clock, e.g. "11:00". Shown to customers. */
  opensAt: string;
  closesAt: string;
}

export interface Dish {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  veg: boolean;
  section: string;
  art: DishArtKind;
  bestseller?: boolean;
  spicy?: boolean;
}

export interface Category { id: string; label: string; art: DishArtKind }

export type AddressKind = 'home' | 'work' | 'other';

export interface Address {
  id: string;
  kind: AddressKind;
  label: string;
  line: string;
  landmark: string;
  location: Point;
  /** Added by the customer in the app (can be edited or deleted). */
  custom?: boolean;
}

/** A neighbourhood customers can pick when adding an address. */
export interface Area {
  name: string;
  location: Point;
}

export interface Rider {
  id: string;
  name: string;
  vehicle: string;
  plate: string;
  rating: number;
}

export interface Coupon {
  code: string;
  title: string;
  description: string;
  kind: 'FLAT' | 'FREE_DELIVERY';
  amount: number; // flat off amount (FLAT)
  minSubtotal: number;
}

export interface Catalog {
  restaurants: Restaurant[];
  dishes: Dish[];
  categories: Category[];
  addresses: Address[];
  riders: Rider[];
  coupons: Coupon[];
  areas: Area[];
}
