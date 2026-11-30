# Design and data decisions

Short notes on choices that aren't obvious from the code. For visual design, see [design-system.md](design-system.md).

## Money is integer paise

Every amount column (`selling_price`, `total_amount`, `amount_received`, `outstanding_amount`, `unit_price`, `line_total`) stores paise. ₹4,850 is `485000`. Floats drift when you add many of them, and a ledger has to match to the paisa. The API sends paise too; the client formats it only at display time (`utils/format.js`).

## Schema changes go through migrations

`server/src/database/migrations/NNN_name.sql` files run in order at startup. `PRAGMA user_version` records the last one applied. Each runs in its own transaction with foreign keys off (table rebuilds need that), and a `foreign_key_check` must pass before it commits.

- `001_initial.sql` uses `IF NOT EXISTS`, because databases created before the runner existed already have those tables at version 0.
- Never edit a migration that has shipped; add a new one.
- `server/test/fixtures/pre-migration-v0.db` is a real version-0 database. A test upgrades it and checks every record survives.

## Transaction types are a lookup table

`transactions.type` references `transaction_types(code)` instead of using a `CHECK (type IN (...))`. A new type is one `INSERT` plus whatever logic it needs.

Current types: `sale`, `purchase`, `payment_received`, `supplier_payment`.

`amount_received` keeps its original name but means *the money that changed hands at the time of the entry*. For a purchase, that's what the shop paid. Queries that sum it must split by type; `dashboardService.getTodaySummary` shows how.

## Customers and suppliers

They're separate tables rather than one "parties" table with a role column. That's simpler to query, and a supplier who also buys from you is rare enough to be two records. Both share the same service code (`partyService.js`) and the same API shape. A transaction has at most one of `customer_id` or `supplier_id`.

## Balances are computed, not stored

Two views define them, and they're the only place that does:

- `customer_balances`: `sale` adds `outstanding_amount`; `payment_received` subtracts `total_amount`. Positive = the customer owes the shop.
- `supplier_balances`: `purchase` adds `outstanding_amount`; `supplier_payment` subtracts `total_amount`. Positive = the shop owes the supplier.

A negative balance is an advance. A new transaction type that affects money must be added to the matching view.

## Constraints the database enforces

- `outstanding_amount = total_amount - amount_received`, and received can't exceed total
- Credit needs a party: `outstanding_amount = 0 OR customer_id IS NOT NULL OR supplier_id IS NOT NULL`
- A transaction can't have both a customer and a supplier
- Any amount received needs a `payment_method`
- Stock can't go negative; line quantities must be above zero
- Phones are 10 digits, unique per table when present. The API strips `+91`, spaces and dashes first
- Product names are unique, case-insensitively
- Deleting a party or product that has transactions is blocked (`ON DELETE RESTRICT`); deleting a transaction removes its items

Foreign keys are enabled on every connection (`PRAGMA foreign_keys = ON`); SQLite leaves them off by default.

## Low stock is decided by the server

`productService.js` holds the threshold (10) and the API returns `isLowStock` on each product, so the client never repeats the rule.

## Time

Timestamps are stored in UTC. "Today" on the dashboard means the IST calendar day, so queries shift by +5:30 before taking the date. The client formats times with `Asia/Kolkata`, whatever the phone's own zone setting.

## Quantity is REAL

Most stock is counted in pieces, but blouse fabric and running material are sold by the metre (7.5 m). Line totals are still rounded to whole paise.

## The voice assistant

**Rule-based first, LLM-ready.** `assistant/ruleParser.js` turns one utterance into slots (customer, product, quantity, price + mode, payment, method, correction, confirm/cancel, question). It is a pure function over the text and the catalogue, so it's cheap to test and works offline. An LLM can replace it later by returning the same shape; nothing else changes. The app never depends on a paid or external API.

**Both scripts.** Chrome's `hi-IN` recogniser mostly returns Devanagari ("यश को 20 साड़ी बेच दी"), and people typing use Latin Hinglish. Every word list has both, Devanagari digits are converted, and Hindi number words are understood ("do hazaar", "ढाई हज़ार").

**Name matching by sound.** Names and products are compared by a phonetic key: Devanagari is transliterated with its vowel signs, then similar sounds are merged (h dropped, ee→i, e→i, o→u, doubles collapsed). "यश" = "Yash" = `yas`, "तेल" = "tel" = `til`, while "Mohan" (`muan`) and "Meena" (`mina`) stay apart. Item names are stored as "Hindi (English)", e.g. "Sarson Tel (Mustard Oil)", and every word in the name counts, so "tel", "सरसों तेल" and "mustard oil" all find it. An exact whole-name match beats a partial one, and "dal" (Toor Dal and Moong Dal) is ambiguous and gets asked.

**Ask, don't guess.** Missing or unclear information becomes a question with quick-reply buttons: which customer, unknown product, quantity, price, payment, method. "200 rupaye mein" for 20 pieces could be per piece or total, so the assistant asks. The list rate is offered as a button, never filled in silently.

**Stateless dialogue.** `dialogue.js` receives `{ text, pending }` and returns the next question or a preview plus the new `pending`. The server keeps no sessions. The client stores the conversation in `sessionStorage`, so a refresh mid-entry loses nothing, and a later turn can correct any slot ("20 nahi, 25 litre thi", "not 20, 25", "UPI nahi, cash").

**Questions answered from the database.** "Yash ke kitne paise baaki hain?" reads `customer_balances`, and "kitna tel bacha hai?" / "How much oil is left?" reads `products`. Asked mid-entry, the answer comes first and then the entry resumes.

## Hindi and English

The language is a per-device setting (Settings screen, stored in `localStorage`), default Hindi.

- **Client:** all UI text lives in `client/src/i18n/strings.js` (`hi` and `en` with the same shape). Changing the language remounts the routes, so dates, units and labels from plain helper functions re-render too.
- **Server replies:** `assistant/replies.js` has a Hinglish set and an English set with the same keys. The client sends `lang` with each assistant message and save, and the dialogue gets the matching set. Accounting is language-independent.
- **Understanding:** the parser always accepts Hindi, Hinglish and English together, so typing works in either mode. Only the reply language follows the setting. English word order differs ("sold … to Yash", "received … from Yash", "how much does Yash owe"), so the parser looks for the party after English markers and before Hindi ones. Corrections run in opposite directions: Hindi "20 nahi 25" means 20 → 25, English "25, not 20" means the same change.
- **Speech:** recognition uses `hi-IN` or `en-IN`, and synthesis prefers a Hindi or Indian-English voice to match.

## The accounting engine

`services/accountingService.js` is the only code that writes sales and payments. Voice confirm, manual entry and both previews call it.

- **The server does the arithmetic.** Line totals, total, outstanding and balance-after are computed from the product row and the input. Totals in the request body are ignored, and a test sends fake totals to prove it.
- **One SQLite transaction per save.** Validate → re-read stock → compute → (create new customer) → insert sale → insert items → reduce stock. Any failure rolls all of it back; a test forces a failure after the sale row is written.
- **Stock can't go negative.** The decrement is `UPDATE … SET quantity = quantity - ? WHERE id = ? AND quantity >= ?` and must change exactly one row, backed by the table's `CHECK (quantity >= 0)`.
- **No double saves.** Each preview returns a `requestId`, saved in `transactions.request_id` (unique). Confirming again with the same id returns the original transaction with `duplicate: true`. Voice "haan" reuses the preview's id, and any change to the entry makes a new one.
- **Payment at the counter** is recorded on the sale itself (`amount_received`, `payment_method`), so the sale and its payment can't disagree. Later payments are separate `payment_received` transactions.
- **Balances are never stored**, so they can't drift. They come from the `customer_balances` view; "updating the customer's balance" is a consequence of inserting the sale.
- **Rules:** quantity > 0 (whole numbers for pieces), price ≥ 0, received ≥ 0 and ≤ total, a method when anything was received, credit only for a named customer, payments only up to the current balance (advances aren't supported yet).
- **Errors have codes** (`INSUFFICIENT_STOCK`, `PAYMENT_EXCEEDS_TOTAL`, …) with details, so the assistant and the form can ask the right follow-up and keep the draft.

## NODE_ENV stays out of .env

Vite reads the root `.env` too. `NODE_ENV=development` there makes `npm run build` ship React's development build (~600 KB instead of ~370 KB). The server defaults to development, and Docker sets production.

## Install scripts are off for the server

better-sqlite3 13 bundles prebuilt binaries (Windows, macOS, Linux; x64 and arm64), but installing from the lockfile still triggers a `node-gyp rebuild`, which fails on machines without a C++ toolchain. `server/.npmrc` sets `ignore-scripts=true` and the Dockerfile passes `--ignore-scripts`; no server dependency needs an install script. A clean clone was tested to install, test and run with no compiler present.

## Line endings

`.gitattributes` forces LF on checkout. Without it, Git on Windows can convert `nginx.conf`, the Dockerfiles and the SQL migrations to CRLF in a fresh clone.
