# Farkle Scorekeeper

A mobile-first Progressive Web App (PWA) for scorekeeping the game of Farkle on Android and iOS, configured for Firebase Hosting at `farkle.mikealbano.com`.

## Features

- **Exact Rules Card Scoring**: Singles (5 = 50, 1 = 100), Three of a Kind (3×1 = 300 by default or toggleable to 1,000, 3×2 = 200 ... 3×6 = 600), 4/5/6 of a kind (1,000 / 2,000 / 3,000), 1–6 Straight (1,500), Three pairs (1,500), 4 of a kind + pair (1,500), and Two triplets (2,500).
- **Quick Combo Builder + Custom Entry**: Tap combos to accumulate your turn score with a live dice-remaining / Hot Dice helper, or enter a custom score manually.
- **Configurable House Rules**: Opening minimum (default 500), winning score (default 10,000), final round toggle, Three 1s value (300 vs. 1,000), and optional −500 penalty for 3 Farkles in a row.
- **Turn History & Undo/Edit**: Fix mis-taps by undoing the last turn or editing/deleting any recorded turn (scores automatically recalculate).
- **Lifetime Stats & Past Games**: Local leaderboard tracking wins, win %, best game, best turn, average bank, and Farkle rate.
- **Tabletop Quality-of-Life**: Warm casino-felt dark theme (with Card Light and System modes), subtle Web Audio sound effects & haptics (with toggles), Screen Wake Lock, safe-area inset padding, and full offline PWA support.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to Firebase Hosting (`farkle.mikealbano.com`)

1. Install/login to the Firebase CLI if needed:
   ```bash
   npx -y firebase-tools@latest login
   ```
2. Associate this directory with your Firebase project (creates `.firebaserc`):
   ```bash
   npx -y firebase-tools@latest use --add
   ```
3. Build and deploy:
   ```bash
   npm run build
   npx -y firebase-tools@latest deploy --only hosting
   ```
4. In the Firebase Console under **Hosting → Add custom domain**, add `farkle.mikealbano.com` and follow the DNS records shown to verify and enable SSL.
