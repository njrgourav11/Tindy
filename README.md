# Tindy — client demo app

Food delivery demo for Berhampur, Odisha. One app, four roles (Customer, Restaurant, Rider, Admin) sharing one live store. Mock data only: no backend, keys, payments, SMS or maps.

Expo SDK 58 · TypeScript strict · Expo Router · Zustand + AsyncStorage · Reanimated · react-native-svg · Figtree. Runs in Expo Go on iOS and Android (no custom native code).

## Run it on your phone (Expo Go)

1. Install **Expo Go** from the App Store or Play Store.
2. On your computer (Node 20+):

```bash
npm install
```

```bash
npx expo start
```

3. Scan the QR code: iPhone with the Camera app, Android from inside Expo Go.
   If the phone and computer are on different networks, use:

```bash
npx expo start --tunnel
```

Login: any 10-digit mobile number starting 6–9. OTP is always **1234**.

## Build an Android APK with EAS

You need a free Expo account. `eas.json` already has a `preview` profile that outputs an `.apk`.

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

```bash
npx eas-cli@latest build -p android --profile preview
```

Accept "Generate a new Android Keystore" when asked. When the build finishes (about 10–20 min) EAS prints a link and QR code; open it on the Android phone to download and install the APK. For an iPhone, Expo Go is the simplest route; an installable iOS build needs a paid Apple developer account.

## Checks

```bash
npm run check
```

Runs `tsc --noEmit` (strict) and the Jest unit tests for pricing, points, opening hours, order transitions, route maths and mock data.

## Demo controls

The small pink **DEMO** tab on the left edge opens the role switcher:

- **Customer / Restaurant / Rider / Admin**: switch instantly. Counts show what's waiting in each role.
- **Auto-play order**: runs one order through every role to Delivered, switching screens with captions. Tap STOP any time.
- **Reset demo**: clears orders, carts, settings and login.

## 3-minute client demo script

**0:00 — Brand and login (20 s).** Open the app: splash with "Hungry? Tindy it." Enter any number, OTP 1234. *"Phone login with OTP; in production this is a real SMS."*

**0:20 — Browse (30 s).** Home: offers, categories, Veg only switch. Point out each restaurant's distance, delivery fee and ETA. Scroll to Chilika Seafood Shack: *"16.8 km, beyond our 15 km limit, so it can't take orders."*

**0:50 — Order (35 s).** Open Silk City Biryani, add Chicken Dum Biryani ×2. Cart: tap TINDY50 (₹50 off from ₹299). Show the bill: item total, distance-slab fee, coupon, sample 5% GST. Proceed to pay, set the demo result to **Fails**, pay → "Payment failed, no money taken". Try again → success. Tracking screen shows the 4-digit **delivery code**. (Also worth showing: switch on **Use Tindy points** in the cart, or pay by **Net banking**.)

**1:25 — Restaurant (25 s).** DEMO → Restaurant. Full-screen alert rings and vibrates. Accept with **15 min**. Open Menu & stock, switch an item to Sold out: *"customers see this instantly."*

**1:50 — Admin (25 s).** DEMO → Admin. Live tab shows the order and the rider offer. Pricing tab: change the 0–3 km fee or switch on **Pause orders beyond 6 km**. *"The customer app updates instantly."* (Switch it back off.)

**2:15 — Rider (35 s).** DEMO → Rider (light theme for sunlight). Accept the offer. DEMO → Restaurant → **Mark food ready**. DEMO → Rider → **Confirm pickup**: the bike moves along the route. Enter the delivery code from the customer screen → **Delivered**. Earnings tab shows the payout.

**2:50 — Close (10 s).** DEMO → Customer: a push banner says the order was delivered and how many points were earned. Rate the food and the rider separately, then tap **Reorder**. *"Every step was live across four apps sharing one system."* To run it hands-free, use **Auto-play order**; **Reset demo** to start over.

## Customer app features

- **Search**: live suggestions (restaurants, cuisines, dishes) with the match in bold, recent searches, popular chips.
- **Addresses**: saved Home / Work / Other; add, edit and delete; "Use my current location" (simulated GPS) with a preview of how many restaurants deliver there.
- **Restaurants**: opening hours, pure-veg tag, distance, fee and ETA from the slab table.
- **Tindy points**: 50 welcome points; earn 5% of the item total on delivery; redeem in the cart for up to 20% of the order (1 point = ₹1); points come back if an order is cancelled or rejected. Referral code with Share on the Account tab.
- **Payment**: UPI, card, net banking (bank picker) and cash (up to 6 km).
- **Alerts**: an in-app push banner at every step (accepted, rider assigned, ready, on the way, delivered) and a Notifications screen.
- **Tracking**: live map, delivery code, masked call to the rider (an in-app call screen that dials nothing).
- **After delivery**: separate food and rider ratings, one-tap reorder from the order or the Orders tab.
- **Account**: edit name, points history, Help & FAQs built from the live fee settings.

## Pricing rules (src/logic/pricing.ts)

| Distance | Fee | Minimum | ETA |
|---|---|---|---|
| 0–3 km | ₹25 | ₹99 | 25–30 min |
| 3–6 km | ₹40 | ₹149 | 30–40 min |
| 6–10 km | ₹65 | ₹249 | 40–50 min |
| 10–15 km | ₹100 | ₹399 | 50–60 min |

No delivery beyond 15 km. Cash only up to 6 km. TINDY50: ₹50 off from ₹299. FREEDEL: free delivery from ₹499. GST: sample 5% on the item total after the coupon and points. Admin can edit fees and minimums, the maximum radius, the 6 km pause and the commission; changes apply immediately.

## Order flow (src/logic/orders.ts)

`PLACED → PREPARING → READY → PICKED_UP → DELIVERED`, plus `REJECTED` (restaurant) and `CANCELLED` (customer, while PLACED).
Rider assignment is separate: `UNASSIGNED → OFFERED → ASSIGNED`. A decline returns to UNASSIGNED and the next online rider is offered. Delivery completes only with the customer's 4-digit code.

## Project layout

```
app/                 Expo Router routes
  index.tsx          splash
  customer/          login, otp, (tabs)/home|search|orders|account, restaurant/[id], cart, address, payment, track/[id], rate/[id]
  restaurant/        orders (+ new-order alert), menu & stock, sales
  rider/             deliveries, earnings (light theme)
  admin/             live orders, overview, pricing, outlets
src/config.ts        app name, tagline, city (change the name here)
src/theme/           typed colours (dark + rider light), spacing, type
src/logic/           pure pricing, order state machine, geo + unit tests
src/data/            mock catalog (restaurants, dishes, addresses, riders, coupons)
src/services/api.ts  service layer; swap mockApi for a real API
src/store/           Zustand store (persisted), selectors, auto-play script
src/components/      UI kit, SVG dish art, map, demo switcher
assets/sounds/       generated new-order chime
```

### Replacing the mocks with a real API

Screens never import mock data. The catalog is loaded through `src/services/api.ts` (`TindyApi.getCatalog`). Implement that interface with HTTP calls and export it as `api`. Order actions are single functions in `src/store/useStore.ts` that call the pure rules in `src/logic`; each maps to one API endpoint (place, accept, reject, ready, offer, accept offer, pick up, deliver), with live updates over a socket replacing the shared local store.
