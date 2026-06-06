# Turner Chores

A daily chore + allowance tracker for Lexi and Blake. React + Vite PWA, Firebase for
shared real-time sync, deployed free on GitHub Pages. Installs to a phone home screen.

Runs 24/7 on GitHub + Firebase servers — your laptop is only needed to deploy changes.

---

## What it does

- PIN login. Each kid sees only their own chores for today. Parents share one PIN for the manager portal.
- Individual animal chores (feed chickens / ducks / dogs, etc.), even/odd dish + tidy rotation, weekday laundry, Saturday reset with the A/B room sets that alternate weekly.
- Allowance: $2.50 per clean day, +$15 per perfect two-week period. Payday math is automatic.
- One reminder (logged by a parent) voids the day for BOTH kids — built-in mutual accountability.
- Per-day override in the manager portal to credit a kid who held up their end (rare).

---

## One-time setup (~15 min)

### 1. Firebase (the database)
1. Go to https://console.firebase.google.com → **Add project** (Google sign-in, free, no card).
2. In the project: **Build → Firestore Database → Create database → Start in production mode**.
3. **Rules** tab → paste the contents of `firestore.rules` from this repo → **Publish**.
4. Project settings (gear icon) → **Your apps** → click the web icon `</>` → register an app.
5. Copy the `firebaseConfig` values it shows you.
6. Paste them into `src/firebase.js`, replacing the `PASTE_...` placeholders.

### 2. GitHub (hosting)
1. Create a new GitHub repo (e.g. `turner-chores`) and push this folder to it on the `main` branch.
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. That's it — the included workflow (`.github/workflows/deploy.yml`) builds and deploys on every push.
4. After the first deploy finishes (Actions tab), your app is live at
   `https://YOUR-USERNAME.github.io/turner-chores/`.

### 3. Send it to the kids
- Text them the link. On the phone: open in the browser → **Share → Add to Home Screen**.
- It now behaves like an installed app with its own icon, full-screen, offline-tolerant.

---

## Default PINs (change immediately in the manager portal → Settings)
- Parent: **1234**
- Lexi: **1111**
- Blake: **2222**

---

## Run locally (optional, for testing changes)
```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

---

## Your annual summer chore reset — no code needed
Log in with the parent PIN, open the manager portal, tap the **pencil icon** (top right) to
open **Edit Chores**. You can:
- add / edit / remove each kid's daily animal chores
- change the dishes and tidy text for even and odd days
- add / edit / remove weekly chores and set which weekday they're due
- rename rooms, switch a room between Set A and Set B, and edit each room's task list
- add or delete entire rooms

At the top of the editor, set **"Apply these changes starting"** (defaults to today). Tap
**Save** and it's stored as a new version effective from that date and syncs to every device.

Point-in-time history: every day is scored against the chore list that was in effect on that
day. So when you do the summer reset, set the effective date to day one of the new schedule —
the old list still governs every day before it, and your recorded history stays accurate.
The chore list lives in the database, so you never touch the code for routine changes.

The seed/default chore list still lives in `src/App.jsx` (`DEFAULT_CHORES`) and is only used
the very first time the app runs against an empty database.

---

## Notes
- Firebase web config is not secret; it ships in the browser by design. Security is in the rules.
- Current rules leave the single state doc open read/write — fine for a small family app. To
  harden: enable Anonymous Auth and change the rule to `allow read, write: if request.auth != null;`.
- Free tiers are far beyond what a two-kid app uses. Expect $0/month.
