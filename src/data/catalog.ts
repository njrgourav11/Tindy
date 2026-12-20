/**
 * Mock catalog for the demo. Coordinates are km on a local Berhampur grid,
 * with the default "Home" address at (0, 0).
 */
import type { Address, Area, Catalog, Category, Coupon, Dish, DishArtKind, Restaurant, Rider } from '@/logic/types';

export const categories: Category[] = [
  { id: 'biryani', label: 'Biryani', art: 'biryani' },
  { id: 'thali', label: 'Odia Thali', art: 'thali' },
  { id: 'seafood', label: 'Seafood', art: 'fish' },
  { id: 'chinese', label: 'Momos', art: 'momo' },
  { id: 'pizza', label: 'Pizza', art: 'pizza' },
  { id: 'sweets', label: 'Sweets', art: 'chhenapoda' },
  { id: 'street', label: 'Chaat', art: 'chaat' },
  { id: 'north', label: 'Tandoor', art: 'kebab' },
];

export const restaurants: Restaurant[] = [
  { id: 'silk-city-biryani', name: 'Silk City Biryani', cuisine: 'Biryani · Mughlai', area: 'Bada Bazar', rating: 4.5, ratingCount: '2.1k', priceForTwo: 400, pureVeg: false, categories: ['biryani', 'north'], art: 'biryani', tint: '#2A1F14', location: { x: 1.2, y: 1.3 }, promoted: true, opensAt: '11:00', closesAt: '23:00' },
  { id: 'ganjam-thali-ghar', name: 'Ganjam Thali Ghar', cuisine: 'Odia · Thali', area: 'Gandhi Nagar', rating: 4.6, ratingCount: '1.4k', priceForTwo: 300, pureVeg: true, categories: ['thali'], art: 'thali', tint: '#1E2614', location: { x: -0.9, y: 0.7 }, opensAt: '11:30', closesAt: '22:30' },
  { id: 'bada-bazar-chaat', name: 'Bada Bazar Chaat Corner', cuisine: 'Street food · Chaat', area: 'Bada Bazar', rating: 4.3, ratingCount: '980', priceForTwo: 150, pureVeg: true, categories: ['street'], art: 'chaat', tint: '#2A2312', location: { x: 0.5, y: 0.45 }, opensAt: '16:00', closesAt: '22:00' },
  { id: 'chhena-poda-co', name: 'Chhena Poda Co.', cuisine: 'Odia sweets · Desserts', area: 'Courtpeta', rating: 4.7, ratingCount: '3.2k', priceForTwo: 200, pureVeg: true, categories: ['sweets'], art: 'chhenapoda', tint: '#2B1A22', location: { x: -2.2, y: 1.8 }, opensAt: '09:00', closesAt: '22:00' },
  { id: 'gopalpur-grill', name: 'Gopalpur Grill House', cuisine: 'Seafood · Coastal', area: 'Ankuli', rating: 4.4, ratingCount: '1.1k', priceForTwo: 600, pureVeg: false, categories: ['seafood'], art: 'fish', tint: '#12222A', location: { x: 2.4, y: -2.6 }, opensAt: '12:00', closesAt: '23:00' },
  { id: 'tandoor-tales', name: 'Tandoor Tales', cuisine: 'North Indian · Tandoor', area: 'Lanjipalli', rating: 4.2, ratingCount: '760', priceForTwo: 500, pureVeg: false, categories: ['north'], art: 'kebab', tint: '#2A1A14', location: { x: 3.5, y: 2.4 }, opensAt: '12:00', closesAt: '23:30' },
  { id: 'rushikulya-momos', name: 'Rushikulya Momos', cuisine: 'Momos · Chinese', area: 'Ambapua', rating: 4.1, ratingCount: '640', priceForTwo: 250, pureVeg: false, categories: ['chinese'], art: 'momo', tint: '#1C1F2A', location: { x: -4.6, y: -3.6 }, opensAt: '12:00', closesAt: '22:30' },
  { id: 'brick-oven', name: 'Brick Oven Pizza Co.', cuisine: 'Pizza · Italian', area: 'Engineering School Rd', rating: 4.3, ratingCount: '890', priceForTwo: 550, pureVeg: false, categories: ['pizza'], art: 'pizza', tint: '#2A1616', location: { x: 5.5, y: -4.5 }, opensAt: '11:00', closesAt: '23:00' },
  { id: 'nh16-dhaba', name: 'NH16 Highway Dhaba', cuisine: 'Punjabi · Dhaba', area: 'Gopalpur Rd', rating: 4.0, ratingCount: '520', priceForTwo: 450, pureVeg: false, categories: ['north', 'thali'], art: 'paneer', tint: '#26200F', location: { x: -7.5, y: 6 }, opensAt: '07:00', closesAt: '23:59' },
  { id: 'chilika-shack', name: 'Chilika Seafood Shack', cuisine: 'Seafood · Odia', area: 'Chhatrapur', rating: 4.5, ratingCount: '410', priceForTwo: 700, pureVeg: false, categories: ['seafood'], art: 'prawn', tint: '#0F2228', location: { x: -10, y: -9 }, opensAt: '12:00', closesAt: '22:00' },
];

let n = 0;
function d(
  restaurantId: string, section: string, name: string, price: number, veg: boolean, art: DishArtKind,
  description: string, flags: { bestseller?: boolean; spicy?: boolean } = {},
): Dish {
  n += 1;
  return { id: `${restaurantId}-${n}`, restaurantId, section, name, price, veg, art, description, ...flags };
}

export const dishes: Dish[] = [
  // Silk City Biryani
  d('silk-city-biryani', 'Biryani', 'Chicken Dum Biryani', 249, false, 'biryani', 'Slow-cooked basmati, tender chicken, fried onions and raita.', { bestseller: true }),
  d('silk-city-biryani', 'Biryani', 'Mutton Biryani', 329, false, 'biryani', 'Rich mutton pieces layered with saffron rice.', { spicy: true }),
  d('silk-city-biryani', 'Biryani', 'Veg Dum Biryani', 189, true, 'biryani', 'Seasonal vegetables, mint and whole spices.'),
  d('silk-city-biryani', 'Starters', 'Chicken 65', 199, false, 'kebab', 'Crispy fried chicken with curry leaves.', { spicy: true }),
  d('silk-city-biryani', 'Starters', 'Paneer Tikka', 209, true, 'paneer', 'Char-grilled cottage cheese with peppers.'),
  d('silk-city-biryani', 'Sides & Drinks', 'Sweet Lassi', 79, true, 'lassi', 'Thick, chilled curd shake.'),
  d('silk-city-biryani', 'Sides & Drinks', 'Phirni', 89, true, 'sweet', 'Creamy rice pudding with cardamom.'),

  // Ganjam Thali Ghar
  d('ganjam-thali-ghar', 'Thalis', 'Odia Veg Thali', 179, true, 'thali', 'Rice, dalma, saga bhaja, besara, khata and papad.', { bestseller: true }),
  d('ganjam-thali-ghar', 'Thalis', 'Special Ganjam Thali', 249, true, 'thali', 'Full thali with chhena tarkari and rasabali.'),
  d('ganjam-thali-ghar', 'Mains', 'Dalma with Rice', 129, true, 'curry', 'Lentils cooked with vegetables, ghee tadka.'),
  d('ganjam-thali-ghar', 'Mains', 'Pakhala Bhata', 99, true, 'rice', 'Fermented rice with badi chura and fried potato.'),
  d('ganjam-thali-ghar', 'Mains', 'Chhena Tarkari', 149, true, 'paneer', 'Cottage cheese dumplings in tomato gravy.'),
  d('ganjam-thali-ghar', 'Sweets', 'Rasabali', 69, true, 'sweet', 'Fried chhena discs in thickened milk.'),

  // Bada Bazar Chaat
  d('bada-bazar-chaat', 'Chaat', 'Dahi Bara Aloo Dum', 79, true, 'chaat', 'Cuttack style dahi bara with spicy aloo dum.', { bestseller: true }),
  d('bada-bazar-chaat', 'Chaat', 'Gupchup (8 pcs)', 49, true, 'chaat', 'Crisp puris with tangy tamarind water.'),
  d('bada-bazar-chaat', 'Chaat', 'Ghuguni Chaat', 59, true, 'chaat', 'Yellow pea curry with onion and sev.', { spicy: true }),
  d('bada-bazar-chaat', 'Snacks', 'Samosa (2 pcs)', 40, true, 'roll', 'Potato filled, with green chutney.'),
  d('bada-bazar-chaat', 'Snacks', 'Masala Dosa', 99, true, 'dosa', 'Crisp dosa with potato masala and chutney.'),
  d('bada-bazar-chaat', 'Drinks', 'Masala Chaas', 39, true, 'lassi', 'Spiced buttermilk.'),

  // Chhena Poda Co.
  d('chhena-poda-co', 'Signature', 'Chhena Poda (250 g)', 149, true, 'chhenapoda', 'Baked caramelised cottage cheese, Odisha\'s favourite.', { bestseller: true }),
  d('chhena-poda-co', 'Signature', 'Rasagola (4 pcs)', 99, true, 'sweet', 'Soft, syrupy and light.'),
  d('chhena-poda-co', 'Signature', 'Chhena Gaja (6 pcs)', 119, true, 'sweet', 'Fried chhena blocks in sugar syrup.'),
  d('chhena-poda-co', 'Cool', 'Rabdi Lassi', 99, true, 'lassi', 'Lassi topped with rabdi and nuts.'),
  d('chhena-poda-co', 'Boxes', 'Festival Sweet Box', 399, true, 'chhenapoda', 'Assorted Odia sweets, 12 pieces.'),

  // Gopalpur Grill
  d('gopalpur-grill', 'Fish', 'Fish Fry (Pomfret)', 329, false, 'fish', 'Whole pomfret, coastal masala, pan-fried.', { bestseller: true }),
  d('gopalpur-grill', 'Fish', 'Machha Besara', 279, false, 'curry', 'Fish in mustard gravy, Odia style.', { spicy: true }),
  d('gopalpur-grill', 'Prawns', 'Chingudi Malai Curry', 349, false, 'prawn', 'Prawns in coconut milk gravy.'),
  d('gopalpur-grill', 'Prawns', 'Prawn Fry', 299, false, 'prawn', 'Crispy fried prawns with onion rings.'),
  d('gopalpur-grill', 'Rice', 'Steamed Rice', 69, true, 'rice', 'Plain white rice.'),
  d('gopalpur-grill', 'Rice', 'Veg Coastal Curry', 189, true, 'curry', 'Vegetables in coconut and curry leaf gravy.'),

  // Tandoor Tales
  d('tandoor-tales', 'Tandoor', 'Tandoori Chicken (Half)', 279, false, 'kebab', 'Charcoal grilled, smoky and juicy.', { bestseller: true }),
  d('tandoor-tales', 'Tandoor', 'Paneer Tikka', 229, true, 'paneer', 'Marinated paneer from the clay oven.'),
  d('tandoor-tales', 'Mains', 'Butter Chicken', 299, false, 'curry', 'Creamy tomato gravy, finished with butter.'),
  d('tandoor-tales', 'Mains', 'Dal Makhani', 199, true, 'curry', 'Black lentils simmered overnight.'),
  d('tandoor-tales', 'Rolls', 'Chicken Kathi Roll', 149, false, 'roll', 'Paratha roll with chicken tikka.'),
  d('tandoor-tales', 'Rolls', 'Paneer Kathi Roll', 139, true, 'roll', 'Paratha roll with paneer tikka.'),

  // Rushikulya Momos
  d('rushikulya-momos', 'Momos', 'Chicken Steamed Momos', 129, false, 'momo', '8 juicy momos with red chutney.', { bestseller: true }),
  d('rushikulya-momos', 'Momos', 'Veg Fried Momos', 109, true, 'momo', 'Crisp fried, cabbage and carrot filling.'),
  d('rushikulya-momos', 'Noodles', 'Chicken Hakka Noodles', 159, false, 'noodles', 'Wok tossed with vegetables.'),
  d('rushikulya-momos', 'Noodles', 'Veg Chowmein', 129, true, 'noodles', 'Street-style chowmein.', { spicy: true }),
  d('rushikulya-momos', 'Mains', 'Chilli Chicken', 199, false, 'kebab', 'Indo-Chinese, dry or gravy.', { spicy: true }),
  d('rushikulya-momos', 'Mains', 'Veg Manchurian', 159, true, 'curry', 'Vegetable balls in tangy gravy.'),

  // Brick Oven
  d('brick-oven', 'Pizza', 'Margherita', 249, true, 'pizza', 'Tomato, mozzarella, basil.', { bestseller: true }),
  d('brick-oven', 'Pizza', 'Chicken Tikka Pizza', 349, false, 'pizza', 'Tandoori chicken, onion, capsicum.'),
  d('brick-oven', 'Pizza', 'Farmhouse Veg', 299, true, 'pizza', 'Mushroom, corn, onion, peppers.'),
  d('brick-oven', 'Burgers', 'Crispy Chicken Burger', 179, false, 'burger', 'Fried chicken, lettuce, mayo.'),
  d('brick-oven', 'Burgers', 'Aloo Tikki Burger', 119, true, 'burger', 'Spiced potato patty.'),
  d('brick-oven', 'Drinks', 'Cold Coffee', 129, true, 'lassi', 'Blended with ice cream.'),

  // NH16 Dhaba
  d('nh16-dhaba', 'Mains', 'Paneer Butter Masala', 249, true, 'paneer', 'Rich tomato and cashew gravy.', { bestseller: true }),
  d('nh16-dhaba', 'Mains', 'Dhaba Chicken Curry', 299, false, 'curry', 'Rustic, home-style chicken curry.', { spicy: true }),
  d('nh16-dhaba', 'Mains', 'Dal Tadka', 169, true, 'curry', 'Yellow dal with ghee and garlic tadka.'),
  d('nh16-dhaba', 'Thalis', 'Punjabi Thali', 299, true, 'thali', 'Two curries, dal, rice, rotis and sweet.'),
  d('nh16-dhaba', 'Breads', 'Butter Naan', 59, true, 'roll', 'From the tandoor.'),
  d('nh16-dhaba', 'Drinks', 'Patiala Lassi', 99, true, 'lassi', 'Tall glass of sweet lassi.'),

  // Chilika Shack (beyond 15 km: shows the "too far" state)
  d('chilika-shack', 'Seafood', 'Chilika Crab Curry', 449, false, 'prawn', 'Mud crab in spicy Odia gravy.', { bestseller: true }),
  d('chilika-shack', 'Seafood', 'Prawn Biryani', 379, false, 'biryani', 'Fresh lake prawns, dum style.'),
  d('chilika-shack', 'Seafood', 'Fish Thali', 299, false, 'thali', 'Rice, dal, fish curry, fry and chutney.'),
  d('chilika-shack', 'Veg', 'Veg Thali', 199, true, 'thali', 'Rice, dal, two sabzis, papad.'),
];

export const addresses: Address[] = [
  { id: 'home', kind: 'home', label: 'Home', line: 'Plot 42, 3rd Lane, Gandhi Nagar', landmark: 'Near Gandhi Nagar Park', location: { x: 0, y: 0 } },
  { id: 'work', kind: 'work', label: 'Work', line: '2nd Floor, Silk City Tower, Gate Bazar', landmark: 'Opposite SBI', location: { x: 1.0, y: 1.6 } },
  { id: 'parents', kind: 'other', label: 'Parents', line: 'House 7, College Square, Ambapua', landmark: 'Behind Ambapua Temple', location: { x: -3.2, y: -3.0 } },
];

export const riders: Rider[] = [
  { id: 'rider-ramesh', name: 'Ramesh Sahu', vehicle: 'Bike', plate: 'OD 07 AB 4521', rating: 4.8 },
  { id: 'rider-priya', name: 'Priya Nayak', vehicle: 'Scooter', plate: 'OD 07 K 1188', rating: 4.9 },
  { id: 'rider-sunil', name: 'Sunil Behera', vehicle: 'Bike', plate: 'OD 07 Q 7702', rating: 4.7 },
];

export const coupons: Coupon[] = [
  { code: 'TINDY50', title: '₹50 off', description: 'On orders of ₹299 or more', kind: 'FLAT', amount: 50, minSubtotal: 299 },
  { code: 'FREEDEL', title: 'Free delivery', description: 'On orders of ₹499 or more', kind: 'FREE_DELIVERY', amount: 0, minSubtotal: 499 },
];

/** Neighbourhoods for new addresses. Grid km from Gandhi Nagar (0, 0). */
export const areas: Area[] = [
  { name: 'Gandhi Nagar', location: { x: 0.2, y: 0.3 } },
  { name: 'Bada Bazar', location: { x: 0.9, y: 1.0 } },
  { name: 'Gate Bazar', location: { x: 1.1, y: 1.7 } },
  { name: 'Courtpeta', location: { x: -1.9, y: 1.4 } },
  { name: 'Lanjipalli', location: { x: 3.0, y: 2.0 } },
  { name: 'Ambapua', location: { x: -3.4, y: -2.6 } },
  { name: 'Ankuli', location: { x: 2.1, y: -2.2 } },
  { name: 'Engineering School Road', location: { x: 4.8, y: -3.9 } },
  { name: 'Gopalpur Road', location: { x: -5.6, y: 4.6 } },
];

export const MOCK_CATALOG: Catalog = { restaurants, dishes, categories, addresses, riders, coupons, areas };
