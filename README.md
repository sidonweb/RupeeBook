# RupeeBook

**A voice-first digital accountant for Indian shopkeepers.** Say a sale in Hindi, Hinglish or English. RupeeBook works out the bill, asks for anything missing, shows a preview, and writes to the books only when you confirm.

> Speak → Understand → Clarify → Preview → Confirm → Update records

<p>
  <img src="docs/screenshots/hi-asks-payment.png" width="200" alt="Assistant asking how much was paid (Hindi mode)">
  <img src="docs/screenshots/hi-preview.png" width="200" alt="Sale preview before saving (Hindi mode)">
  <img src="docs/screenshots/en-saved.png" width="200" alt="Sale saved, English mode">
  <img src="docs/screenshots/settings-language.png" width="200" alt="Language setting">
</p>

## Contents

1. [Problem](#problem) · 2. [Who it's for](#who-its-for) · 3. [Features](#features) · 4. [Quick start (Docker)](#quick-start-docker) · 5. [Language: Hindi or English](#language-hindi-or-english) · 6. [Demo workflow](#demo-workflow) · 7. [Sample voice commands](#sample-voice-commands) · 8. [Local development](#local-development) · 9. [Environment variables](#environment-variables) · 10. [Deploy on Railway](#deploy-on-railway) · 11. [Architecture](#architecture) · 12. [Data and sample data](#data-and-sample-data) · 13. [API](#api) · 14. [Folder structure](#folder-structure) · 15. [Testing](#testing) · 16. [Known limitations](#known-limitations)

## Problem

Most small shops in India still keep accounts in a paper *bahi-khata*, or not at all. Accounting apps exist, but they're built around forms and typing on a small screen. That's slow at a busy counter and hard for owners who'd rather speak than type.

The result is familiar: unrecorded credit (*udhaar*), stock counts that drift, and no quick answer to "how much does this customer owe me?".

RupeeBook lets the shopkeeper simply say what happened, the way they'd tell a helper, and turns it into correct, validated accounting entries.

## Who it's for

- Neighbourhood kirana / general stores and small wholesalers (the sample data is a kirana store).
- Family-run businesses where several people record sales on a shared phone.
- Users with limited digital literacy, on inexpensive Android phones.

## Features

- **Voice entry:** Web Speech API with a live transcript. In Hindi mode (`hi-IN`) it reads Devanagari ("यश को 20 लीटर तेल बेच दी") and Latin Hinglish ("Yash ko 20 litre tel bech di"), plus Hindi number words ("do hazaar", "ढाई हज़ार"). In English mode (`en-IN`) it understands sentences like "Sold 20 litres of mustard oil to Yash at 200 per litre".
- **Hindi or English, switchable in Settings:** screens, assistant replies, the microphone language and the spoken voice all follow the choice.
- **Clarifies instead of guessing:** asks for missing payment, payment method, quantity or price; asks which customer when two match ("Gupta"); asks which item when two match ("dal"); offers to add an unknown customer; flags an unknown item. Answers can be one tap on a quick-reply button.
- **Preview before saving:** a bill-style card with every figure calculated by the server, including stock before → after and the customer's balance before → after. **Edit** (form in a sheet), spoken corrections ("20 nahi, 25 litre thi" / "not 20, 25"), **Cancel**, and a prominent **Confirm** (or say "haan" / "yes").
- **Accounting engine:** one server-side service validates, checks stock, calculates totals and outstanding, and saves the sale, its items, the payment and the stock reduction in **one SQLite transaction**. Duplicate submissions are impossible, and any failure rolls everything back.
- **Spoken replies:** SpeechSynthesis, preferring a Hindi or Indian-English voice to match the language, always shown as text too, with replay and mute.
- **Business questions:** "Yash ke kitne paise baaki hain?" / "How much does Yash owe?" and "Mere paas kitna tel bacha hai?" / "How much oil is left?" are answered from the database.
- **Payments:** "Yash ne 1000 cash diye" / "Yash paid 1000 cash" records a payment against the balance.
- **Manual fallback:** a full sale form with the same preview, confirm and accounting service. The voice screen also has a typing box.
- **Screens:** dashboard (today's sales and purchases, money in/out, receivables, payables, stock value, recent entries), inventory with search and item detail, customers and suppliers with balances and history, entry history with filters and detail, settings.
- **Mobile-first:** built and tested at 320–360px widths, with 48px+ touch targets, a bottom tab bar with a raised mic for one-handed use, and a side menu on tablet/desktop. Drafts and conversations survive a page refresh.

## Quick start (Docker)

Requires Docker with Compose v2. **No `.env` file and no API keys are needed.**

```bash
git clone https://github.com/<your-username>/rupeebook.git
cd rupeebook
docker compose up
```

Open **http://localhost:8088**, then tap **बोलें / Speak** (the mic in the bottom bar).

- On first start the server creates the SQLite database in a Docker volume, runs the migrations and loads the sample data. Data survives `docker compose restart`, `down`/`up` and image rebuilds.
- `docker compose down -v` deletes the volume; the next start re-seeds from scratch.
- Port 8088 already taken? Run `APP_PORT=9000 docker compose up`, or set it in `.env`.

**Use Chrome** (desktop or Android) for voice. The microphone only works on `https://` or `localhost`; see [Known limitations](#known-limitations).

## Language: Hindi or English

Tap the ⚙ gear in the header (phones) or **Settings** in the side menu (tablet/desktop).

| | Hindi (default) | English |
|---|---|---|
| Screens | Hindi (Devanagari) | English |
| Assistant replies (shown and spoken) | Hinglish, e.g. "Yash ke ₹2,000 baaki hain." | English, e.g. "Yash owes ₹2,000." |
| Microphone | `hi-IN`: best for Hindi and Hinglish | `en-IN`: Indian-English sentences |
| Spoken voice | Hindi voice if the phone has one | Indian-English voice |

The choice is remembered on the device. Typed commands are understood in either mode, because the parser handles Hindi, Hinglish and English together; only the reply language changes. Item names are stored in both languages ("Sarson Tel (Mustard Oil)"), so "tel", "सरसों तेल" and "mustard oil" all find the same item.

## Demo workflow

The sample data starts with customer **Yash** owing **₹0** and **100 litres** of **Sarson Tel (Mustard Oil)** in stock.

**Hindi mode**

| # | Say (or type in the box under the mic) | RupeeBook |
|---|---|---|
| 1 | `Yash ko 20 litre sarson tel bech di, 200 rupaye litre.` | "Yash se kitna payment mila? Total ₹4,000 hai." with chips showing what it understood |
| 2 | `2,000 UPI se diye.` | Preview: Yash, Sarson Tel × 20 L @ ₹200, total ₹4,000, received ₹2,000 (UPI), remaining ₹2,000, stock 100 → 80 |
| 3 | *(optional)* tap **बदलें** and change the quantity, or say `20 nahi, 25 litre thi` | Updated preview; nothing saved yet |
| 4 | Tap **सही है, सेव करें**, or say `haan` | "Sale successfully record ho gayi. Yash ke ₹2,000 baaki hain." (spoken and shown) |
| 5 | `Yash ke kitne paise baaki hain?` | "Yash ke ₹2,000 baaki hain." |
| 6 | `Mere paas kitna tel bacha hai?` | "Aapke paas 80 litre Sarson Tel bacha hai." |

**English mode** (Settings → English)

| # | Say | RupeeBook |
|---|---|---|
| 1 | `Sold 20 litres of mustard oil to Yash at 200 per litre` | "How much did Yash pay? The total is ₹4,000." |
| 2 | `2000 by UPI` | Preview, same figures |
| 3 | `not 20, 25` *(optional)* | Updated preview |
| 4 | `yes` | "Sale recorded. Yash owes ₹2,000." |
| 5 | `How much does Yash owe?` / `How much oil is left?` | "Yash owes ₹2,000." / "You have 80 litres of Mustard Oil left." |

Then open **लेन-देन / Entries** or **ग्राहक / Customers → Yash** to see the saved sale, and try **फ़ॉर्म से बिक्री लिखें / Record a sale with the form** on the dashboard for the manual flow.

<p>
  <img src="docs/screenshots/hi-dashboard.png" width="200" alt="Dashboard, Hindi">
  <img src="docs/screenshots/en-dashboard.png" width="200" alt="Dashboard, English">
  <img src="docs/screenshots/hi-inventory.png" width="200" alt="Stock list">
  <img src="docs/screenshots/en-form.png" width="200" alt="Manual sale form">
</p>

## Sample voice commands

| Intent | Hindi / Hinglish | English |
|---|---|---|
| Sale | `Yash ko 20 litre sarson tel bech di, 200 rupaye litre` · `यश को 20 लीटर तेल बेच दी 200 रुपए पर लीटर` · `Yash ko 5 kilo chawal bech di` (asks the rate, offering the list rate) · `20 litre tel Yash ko 200 rupaye mein de di` (asks: ₹200 per litre or for all 20?) | `Sold 20 litres of mustard oil to Yash at 200 per litre` · `Yash bought 5 kg rice at 90 per kg` · `Sold 20 litres oil to Yash for 4000` (asks: per litre or total?) |
| Sale with payment | `Yash ko 5 litre tel bech di 200 per litre, 500 cash mile` | `Sold 5 litres of oil to Yash at 200 per litre, 500 cash received` |
| Payment answer | `2,000 UPI se diye` · `poora mila` · `kuch nahi mila` / `udhaar` | `2000 by UPI` · `full payment` · `nothing` / `on credit` |
| Payment received | `Yash se 2000 rupaye UPI se mile` · `Yash ne 1000 cash diye` | `Yash paid 1000 cash` · `Received 500 from Meena by UPI` |
| Correction | `20 nahi, 25 litre thi` · `UPI nahi, cash` · `Sharma ko` | `not 20, 25` · `25, not 20` |
| Confirm / cancel | `haan` · `sahi hai, save karo` · `cancel` · `nahi` | `yes` · `save it` · `cancel` · `no` |
| Questions | `Yash ke kitne paise baaki hain?` · `Mere paas kitna tel bacha hai?` | `How much does Yash owe?` · `What is Meena's balance?` · `How much oil is left?` |
| Clarification cases | `Gupta ko 5 kilo atta…` (two Guptas) · `Yash ko 2 kilo dal…` (Toor or Moong?) · `Mohan ko 5 litre tel…` (unknown → "add new customer") · `Yash ko 500 litre tel…` (only 100 in stock) | same, in English |

Units understood: litre/लीटर, kg/kilo/किलो, packet/पैकेट, dozen/दर्जन, piece/पीस. Payment methods: cash/नकद, UPI/PhonePe/GPay/Paytm, bank/NEFT/IMPS, cheque.

## Local development

Requires **Node.js 24+**. No C++ toolchain is needed, because better-sqlite3 ships prebuilt binaries.

```bash
npm run setup     # installs root, server and client dependencies
npm run dev       # API on http://localhost:4000, app on http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run setup` | Install all dependencies |
| `npm run dev` | API (auto-restarts on change) and Vite dev server |
| `npm test` | 72 server tests (see [Testing](#testing)) |
| `npm run build` | Production build of the client into `client/dist` |
| `npm run db:reset` | Delete the local database and reload the sample data (stop `npm run dev` first; Windows locks the open file) |

Dev builds also include `/design-system`, a live reference of every design token and UI component.

## Environment variables

**All optional.** The app, `npm run dev` and `docker compose up` all start without a `.env` file. Copy `.env.example` to `.env` only to change something. One file is read by the server, Vite and Docker Compose.

| Variable | Default | Used by | Purpose |
|---|---|---|---|
| `PORT` | `4000` | server | API port |
| `DATABASE_PATH` | `data/rupeebook.db` (Docker: `/app/data/rupeebook.db`) | server | SQLite file, relative to `server/`; `:memory:` for throwaway runs |
| `SEED_ON_EMPTY` | `true` | server, compose | Load sample data when the database has no products |
| `NODE_ENV` | `development` (Docker: `production`) | server | Don't set it in `.env`: Vite reads that file and would build React in dev mode |
| `VITE_SHOP_NAME` | `मेरी दुकान` / `My Shop` | client build | Shop name in the header |
| `VITE_API_BASE_URL` | empty → same-origin `/api` | client build | Only if the API is hosted elsewhere |
| `VITE_DEV_API_TARGET` | `http://localhost:$PORT` | Vite dev server | Where the dev proxy sends `/api` |
| `APP_PORT` | `8088` | compose | Host port for the app |
| `CLIENT_DIST_PATH` | unset (root `Dockerfile`: `/app/public`) | server | Built client for the server to serve itself; only used by the single-container deploy |

There are **no API keys or secrets**: speech recognition and synthesis run in the browser, and the parser runs on the server. The interface language is a per-device setting in the app, not an environment variable.

## Deploy on Railway

Railway runs the app as **one service**: the root [`Dockerfile`](Dockerfile) builds the React client and the Express server serves both `/api` and the client. ([`railway.json`](railway.json) selects that Dockerfile and sets the `/api/health` health check.) `docker compose up` is unchanged and doesn't use these files.

1. On [railway.com](https://railway.com), **New Project → Deploy from GitHub repo** and pick this repo.
2. In the service, **add a volume** mounted at **`/app/data`**. Without it the SQLite database is wiped on every deploy.
3. **Settings → Networking → Generate Domain.** Railway serves it over https, which the microphone needs.
4. Optional: set `VITE_SHOP_NAME` under **Variables**, then redeploy.

Railway sets `PORT` itself; don't set it. The first start loads the sample data (`SEED_ON_EMPTY=true`). Use one replica only: SQLite on a volume can't be shared.

## Architecture

```
┌──────────── Browser (React + Vite, Tailwind) ─────────────┐
│ Web Speech API (hi-IN / en-IN) ─► transcript ─┐            │
│ typing box / quick replies ───────────────────┤            │
│                                               ▼            │
│  useVoiceAssistant: messages, pending entry, preview       │
│  (sessionStorage, survives refresh)                        │
│  SpeechSynthesis ◄── reply text      i18n: strings.js      │
└──────────────┬────────────────────────────▲───────────────┘
               │ POST /api/assistant/message │ { reply, options, pending, preview, commit }
               │   { text, pending, lang }   │
               ▼                             │
┌──────────── Server (Node 24, Express 5) ───┴──────────────┐
│ assistant/ruleParser  text → slots (customer, item, qty,   │
│                       price, payment, correction…)         │
│                       Hindi, Hinglish and English          │
│ assistant/dialogue    fills missing slots one question at  │
│                       a time; stateless: pending echoed    │
│ assistant/replies     Hinglish and English reply texts     │
│ services/accounting   prices, checks stock: preview only   │
│                                                            │
│ POST /api/sales (commit + requestId)                       │
│  └► accountingService.recordSale: ONE SQLite transaction   │
│     validate → re-read stock → total → outstanding →       │
│     insert sale + items → reduce stock (guarded)           │
└──────────────┬────────────────────────────────────────────┘
               ▼
        SQLite (better-sqlite3, WAL, foreign keys on)
        balances via customer_balances / supplier_balances views
```

Key decisions (more in [`docs/decisions.md`](docs/decisions.md)):

- **The backend is the source of truth for money.** The client never sends totals, and any it sends are ignored. Amounts are integer paise.
- **Nothing is written before confirm.** The assistant and preview endpoints only read.
- **No double saves.** Each preview gets a `requestId` (unique column), so a second confirm returns the first transaction. The UI also locks the button against fast repeated taps.
- **Balances are computed by SQL views, never stored,** so they can't drift from the transactions.
- **The parser is replaceable.** `ruleParser.js` is a plain function. An LLM returning the same shape can replace it without touching the dialogue or accounting code. The app doesn't depend on any external API.
- **Untrusted input is checked.** `pending` from the client is sanitised, and names and prices are reloaded from the database every turn.

The design system is documented in [`docs/design-system.md`](docs/design-system.md).

## Data and sample data

- **Schema:** `products`, `customers`, `suppliers`, `transactions` (type, party, total, received, method, outstanding, `request_id`), `transaction_items`, a `transaction_types` lookup, and the `customer_balances` / `supplier_balances` views. The database enforces foreign keys and CHECK constraints: stock ≥ 0, received ≤ total, outstanding = total − received, credit only with a named party, phone format.
- **Migrations** (`server/src/database/migrations/NNN_*.sql`) run automatically on startup. `PRAGMA user_version` tracks the last one applied, and existing records are kept.
- **Seed** (`server/src/database/seed.js`) runs when the database has no products (`SEED_ON_EMPTY=true`). It's a kirana store:
  - 13 items: Sarson Tel (Mustard Oil) 100 L at ₹200, Basmati Chawal, Atta, Cheeni, Toor Dal and Moong Dal, Namak, Chai Patti, Haldi, Sabun, Biscuit, Doodh, Ande. Four are low on stock.
  - 8 customers, including **Yash** (₹0) and two "Gupta"s.
  - 5 suppliers, including **Ramesh**.
  - About a week of sales, purchases and payments, so the dashboard isn't empty.
  - Item names are "Hindi (English)"; replies use the half that matches the language.
- **Units:** litre, kg (both fractional allowed), packet, dozen, piece (whole numbers only).
- **Reset:** `npm run db:reset` locally, or `docker compose down -v && docker compose up` in Docker.

## API

Responses are `{ "data": … }` or `{ "error": { "message", "code", "details?" } }`. All amounts are integer **paise** (₹1 = 100).

| Method | Path | Body / query → response |
|---|---|---|
| POST | `/api/assistant/message` | `{ text, pending, lang }` or `{ edit: sale, pending, lang }` → `{ state, reply, options, pending, preview?, commit?, understood? }`. `lang` is `hi` (default) or `en`; `state` is one of `clarification`, `preview`, `confirm`, `answer`, `cancelled`, `error` |
| POST | `/api/sales/preview` | `{ customer: {id} \| {newName} \| null, items: [{ productId, quantity, unitPrice }], amountReceived, paymentMethod }` → `{ preview, requestId }` |
| POST | `/api/sales` | Same body plus `requestId` (and optional `lang` for the reply) → 201 `{ transaction, customerBalance, reply }`; repeat → 200 with `duplicate: true` |
| POST | `/api/payments/preview`, `/api/payments` | `{ customerId, amount, paymentMethod[, requestId, lang] }` |
| GET | `/api/dashboard` | Today's totals, receivable, payable, inventory summary, recent entries |
| GET | `/api/products`, `/api/products/:id` | Includes `isLowStock` |
| GET | `/api/customers`, `/api/suppliers` (`/:id`) | Lists: `{ items, pending }`; positive `balance` = money pending |
| GET | `/api/transactions`, `/api/transactions/:id` | `?type=sale,purchase&customerId=&supplierId=&productId=&limit=&offset=` → `{ items, hasMore }`; detail includes line items |
| GET | `/api/health` | Includes a database check |

Error codes the UI acts on: `INSUFFICIENT_STOCK`, `PAYMENT_EXCEEDS_TOTAL`, `PAYMENT_METHOD_REQUIRED`, `CREDIT_NEEDS_CUSTOMER`, `PAYMENT_EXCEEDS_BALANCE`, `NOTHING_DUE`, `CUSTOMER_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `INVALID_QUANTITY`, `VALIDATION_FAILED`.

Example: record a sale without the UI:

```bash
curl -s -X POST localhost:8088/api/sales/preview -H 'Content-Type: application/json' \
  -d '{"customer":{"id":1},"items":[{"productId":1,"quantity":20,"unitPrice":20000}],"amountReceived":200000,"paymentMethod":"upi"}'
# then POST the same body plus the returned "requestId" to /api/sales
```

## Folder structure

```
rupeebook/
├── docker-compose.yml        client (nginx) + server (Node) + named volume
├── Dockerfile, railway.json  single-container deploy (Railway): server also serves the client
├── .env.example              every variable, all optional
├── client/                   React app
│   ├── Dockerfile, nginx.conf
│   └── src/
│       ├── i18n/             strings.js (Hindi + English), language context
│       ├── pages/            one file per route (incl. Settings)
│       ├── components/
│       │   ├── ui/           design system (Button, TextField, Sheet, List…)
│       │   ├── voice/        chat bubbles, mic, composer, footer
│       │   ├── sales/        sale form, sale/payment preview cards
│       │   ├── transactions/ row, history, detail sheet
│       │   └── dashboard/
│       ├── hooks/            useVoiceAssistant, useSpeechRecognition, useSpeechSynthesis, …
│       ├── services/         API calls only
│       ├── utils/            ₹/date/unit formatting, transaction labels
│       └── styles/           Tailwind tokens
├── server/
│   ├── Dockerfile, .npmrc
│   ├── src/
│   │   ├── assistant/        lexicon, numbers, phonetic matching, ruleParser, dialogue, replies
│   │   ├── services/         accountingService (all writes) + read queries
│   │   ├── controllers/ routes/ validators/ middleware/ utils/
│   │   └── database/         migrations/, migration runner, seed, reset
│   └── test/                 parser, voice flow (HTTP, both languages), API, migrations
└── docs/                     decisions.md, design-system.md, screenshots/
```

## Testing

```bash
npm test
```

72 tests (Node's built-in runner, fresh in-memory SQLite per file):

- **`voiceFlow.test.js`:** the full demo scenario over HTTP, checking the stored rows directly in SQLite (₹4,000 / ₹2,000 / ₹2,000, stock 80, balance ₹2,000), plus the same flow in English mode. Also covers: duplicate confirm, insufficient stock, correction, unknown customer and item, overpayment, negative/fractional values, fake client totals ignored, walk-in credit refused, rollback after a failure mid-save, payments, manual entry, fully paid sales, tampered `pending`.
- **`parser.test.js`:** Hinglish, Devanagari and English phrasings, number words, corrections in both directions, questions, phonetic matching.
- **`api.test.js`, `migrations.test.js`:** endpoints, validation, and upgrading a real pre-migration database without losing records.

## Known limitations

- **Microphone needs https or localhost.** Browsers refuse the mic on plain-http LAN addresses, so opening `http://192.168.x.x:8088` on a phone disables it (the app says so and offers typing and the form). To demo voice on a phone, serve over HTTPS (any tunnel or reverse proxy), or use Chrome's `chrome://inspect` → *Port forwarding* so the phone opens `localhost:8088`.
- **Browser support.** Speech recognition works in Chrome (desktop/Android) and Edge. Firefox and some in-app browsers don't support it and fall back to typing and the form. Chrome's recogniser sends audio to Google's service, so voice needs an internet connection. RupeeBook itself sends nothing to third parties.
- **Language modes.** English mode listens with `en-IN`, which handles Hinglish poorly; Hindi mode is better for mixed speech. Hindi-mode replies are Latin Hinglish (as in the product brief), which a Hindi voice reads understandably but not perfectly. The language setting is per device, not per user.
- **The parser is rule-based.** It covers the common sale, payment, correction and question phrasings in the tables above. Anything else gets a polite "didn't understand" with an example, never a guess. An LLM can be plugged in behind the same interface later.
- **Scope of the prototype:**
  - One item per voice sale (the API accepts several lines).
  - Purchases and supplier payments appear on screens and in the sample data but aren't recorded by voice yet.
  - Payments larger than the balance (advances) are refused.
  - No login or multi-user accounts; single shop, single SQLite file.
- **Automated tests don't cover real speech capture.** Headless browsers have no microphone, so the end-to-end tests use typed text, which follows the same path as recognised speech. Voice input itself should be tried manually in Chrome.
