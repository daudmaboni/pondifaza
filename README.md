# PondiFaza

Mobile-first football tips site for Tanzania. It posts a free slip (mkeka) every day, sells VIP passes paid by mobile money, and settles every result automatically from live scores. Losses stay visible.

Customers can switch between Kiswahili (default) and English with the SW | EN pill; the choice is saved in a cookie. All customer text lives in `src/lib/i18n.ts`. The admin panel stays in Kiswahili. Code and comments are in English.

## Run it (2 minutes, no accounts needed)

```bash
npm install
npm run dev            # http://localhost:3000
```

With no keys in `.env.local` the app runs in **demo mode**: 30 days of sample slips, sample fixtures, and SMS codes shown on screen instead of sent. Data resets on restart.

- Customer: open `/jisajili`, register with any `07…` number, type the code shown on screen.
- Admin: open `/ingia/admin`, use **0700 000 000** and password `demo-admin-2026`.

```bash
npm test               # settlement rules (16 tests)
npm run typecheck
npm run lint
npm run build
```

## Go live

1. **Supabase**: create a project, run the files in `supabase/migrations/` in order in the SQL editor, copy the URL and the **secret key** (`sb_secret_…`, or the legacy service role key).
2. **Secrets**: copy `.env.example` to `.env.local` (and to Netlify → Project configuration → Environment variables, marking keys and secrets as secret) and fill it in. Put your own phone in `ADMIN_PHONES` before you register.
3. **API-Football**: free key at api-football.com. The free plan (100 requests/day) is enough to start, because the engine only asks about matches you picked.
4. **Beem Africa SMS**: create an account, register a sender name, add the keys. Confirm the send endpoint in `src/lib/sms.ts` against your Beem docs.
5. **Payment numbers**: add the numbers customers pay to (M-Pesa, Mixx by Yas, Airtel Money, HaloPesa or a Lipa Namba) in **Admin → Malipo → Namba za kupokea malipo**. `NEXT_PUBLIC_LIPA_NAMBA` is only a fallback until the first number is added.
6. **Deploy** on Netlify (`pondifazabet`). It auto-deploys from `main`.
7. **Results job**: `netlify/functions/settle.mts` is a Netlify scheduled function that calls `/api/cron/settle` every 15 minutes with `CRON_SECRET`. Nothing to set up beyond that key. The admin dashboard also has an **Angalia matokeo sasa** button.

8. **Admin password**: admins log in at `/ingia/admin` with phone + password (customers keep the 4-digit PIN). Create or reset an admin in the Supabase SQL editor:
   ```sql
   insert into public.users (name, phone, is_admin, password_hash)
   values ('Jina', '+2557XXXXXXXX', true, extensions.crypt('PASSWORD', extensions.gen_salt('bf', 10)))
   on conflict (phone) do update set is_admin = true, password_hash = excluded.password_hash, failed_pins = 0, locked_until = null;
   ```

## How it is built, and why

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js 16 (App Router) + TypeScript | One codebase for pages and server logic; types catch mistakes before customers do |
| Styling | Tailwind CSS 4, self-hosted fonts | Fast on cheap Android phones; no font requests to Google on slow data |
| Database | Supabase Postgres | Hosted Postgres with a free tier; rules like "picks lock at kickoff" are enforced by the database itself |
| Login | SMS code once, then 4-digit PIN, 90-day session | Simple for non-technical users; the code proves the number, the PIN only unlocks a known phone and locks after 5 wrong tries |
| Payments | Customer picks a network, sends to our number, types the number they paid from + transaction ID; admin confirms | Works today without a payment API; each transaction ID can only be used once. WhatsApp is not the sales channel because WhatsApp's business policy restricts gambling-related messaging |
| Live scores | API-Football | All leagues on every plan, including the NBC Premier League |
| SMS | NextSMS (Beem as fallback) | Tanzanian provider, local sender IDs, TZS billing |
| Install | PWA (manifest + icon) | Installable from the browser, no Play Store review for betting content |

### Where things live

```
src/lib/settle.ts        Pure settlement rules (tested in settle.test.ts)
src/lib/engine.ts        Results engine: fetch finished fixtures, settle picks, flag odd cases
src/lib/football.ts      API-Football client (+ sample data in demo mode)
src/lib/auth.ts          Sessions, SMS codes, PIN hashing
src/lib/views.ts         VIP gating on the server + 30-day record
src/lib/store/           Storage interface: supabase.ts (live) and mock.ts (demo)
src/app/(site)/          Customer pages: Leo, VIP, Matokeo, Jisajili, Ingia, Lipa, Akaunti, Jinsi
src/app/admin/           Admin: dashboard, Post mkeka, Malipo, Matokeo (review), Wateja
src/app/api/cron/settle  Endpoint the scheduler calls
supabase/migrations/     Database schema, locks and atomic functions
```

### Trust rules (the selling point)

- A slip can only be published before its first kickoff (database check).
- After kickoff a pick can't be edited or deleted (database trigger), and slips can't be deleted at all.
- Results come from the API on the **90-minute score**. Only `FT`/`AET`/`PEN` with a score are settled automatically.
- Postponed, abandoned, walkover and other odd statuses go to **Admin → Matokeo** for a human decision. The reason is saved and shown publicly.
- Settled VIP slips become public on the Matokeo page: today's picks are paid, history is free.
- Every admin action and every settlement is written to an append-only `audit_log`.

### Security notes

- The browser never talks to the database. All reads and writes run on the server with the service-role key, and Row Level Security is on with no policies, so the public key can read nothing.
- Locked VIP slips are turned into a teaser (league, kickoff time, total odds) on the server, so team names and picks never reach a non-paying browser.
- Every admin server action re-checks that the caller is an admin.

### Glide UX rules applied

Buttons scale when pressed (0.16 s) and say what happened ("Imenakiliwa ✓", "Inatuma…"). Skeletons show the page shape while it loads. Forms validate inline, tick fields as they become valid, and keep the button off until valid. The top bar hides on scroll down. There's one accent colour (yellow) for actions, and red only for danger. The logout sheet rises from the bottom and closes with ×, a tap outside, or Esc. Removing a pick or rejecting a payment gives a 6-second Undo. The Matokeo tab and the chosen pass are remembered on the device. Empty states always offer a next step. Animations are turned off when the phone asks for reduced motion.

## Not built yet (phase 2)

USSD push payments (AzamPay/Selcom) with automatic activation, VIP expiry reminders by SMS, referral codes, a share image for winning slips, and live scores during matches.

18+ only. Check with the Gaming Board of Tanzania and a lawyer before taking paid subscriptions.
