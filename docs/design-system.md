# RupeeBook design system

RupeeBook should feel like a dependable munim (bookkeeper) who listens, not like accounting software. Shopkeepers use it standing at the counter, often one-handed, on cheap Android phones in bright light.

- **Tokens:** `client/src/styles/index.css` (`@theme`). Components use token names, never hex values.
- **Live reference:** run `npm run dev` and open `/design-system` (dev builds only).

## Principles

1. **One main action per screen.** It's the biggest, darkest thing. Everything else is secondary or ghost.
2. **Money is read before it's understood.** Amounts are bold, tabular, and coloured by meaning, never by decoration.
3. **Words over icons.** Every icon has a Hindi label next to it, except universal ones (back, close, call) which get an `aria-label`.
4. **Fewer boxes.** Group related things in one panel or list, and separate items inside it with dividers. Don't nest cards.
5. **Thumb first.** Primary actions and navigation sit at the bottom of the screen.

## Colour

| Role | Token | Use |
|---|---|---|
| Page | `page` #f6f5f1 | App background, warm like ledger paper |
| Surface | `surface` #fff | Panels, lists, sheets |
| Sunken | `sunken` | Pressed states, neutral icon discs |
| Lines | `line`, `line-strong` | Dividers; input and secondary-button borders |
| Text | `ink`, `ink-muted`, `ink-subtle` | Primary text, secondary text, placeholders and decorative only |
| Primary | `brand-700` #1c426e | Primary buttons, active nav, the voice entry card. `brand-50`/`100` for tints |
| Secondary | `marigold-400` #f5b82e | **Only** the voice assistant: mic button, voice nav item. Text on it is `ink` |
| Success | `success` #12704f | Money in, saved, fully paid |
| Danger | `danger` #b42318 | To collect from customers (लेना), errors, out of stock |
| Warning | `warning` #a64b07 | To pay suppliers (देना), low stock, money going out |

Each status colour has a `-soft` background for badges and icon discs. Never put coloured text on a coloured background of a different hue.

Primary, success, danger and warning text all pass WCAG AA on `surface` and `page`. `ink-subtle` doesn't pass for body text, so only use it for placeholders and decoration.

## Typography

System fonts: Noto Sans/Roboto plus Noto Sans Devanagari, all bundled with Android, so there's nothing to download. The root size is **17px**, so all rem values scale up slightly.

| Token | Size | Use |
|---|---|---|
| `text-display` | 34px | The one hero figure on a screen (today's sales) |
| `text-title` | ~23px | Page titles |
| `text-heading` | 19px | Section and panel headings, large buttons |
| `text-body` | 17px | Default. List titles |
| `text-label` | ~15px | Secondary lines, form labels, chips |
| `text-caption` | ~14px | Tab-bar labels, tiny metadata |

Weights: 700 for headings and money, 600 for labels and buttons, 400 for body. Line heights are generous (1.4–1.5) because Devanagari matras need the room.

Put amounts in the `amount` utility (tabular digits, no wrapping) or use `<Amount>`. Format with `formatRupees`, which gives Latin digits with Indian grouping (₹1,25,000).

## Spacing

The Tailwind 4px scale, scaled by the 17px root.

- Page gutter `px-4`; from `md` up, `px-8`
- Inside panels and rows: `px-4 py-3`
- Between sections `space-y-5`; inside a section `space-y-2`
- Content width: `max-w-lg` on phones, `max-w-3xl` from `md`

## Radius, borders, shadows

| Token | Px | Use |
|---|---|---|
| `rounded-sm` | 6 | Badges |
| `rounded-md` | 10 | Buttons, inputs, icon buttons |
| `rounded-lg` | 14 | Panels, lists, chat bubbles |
| `rounded-xl` | 20 | Bottom sheet top corners |
| `rounded-full` | – | Mic button, filter chips, avatars |

Separation comes from 1px `line` borders. There are only two shadows: `shadow-raised` (the floating mic) and `shadow-overlay` (sheets). Panels have no shadow.

## Touch targets

- Minimum 48px for anything tappable (`min-h-12`, `size-12`). List rows are 64px or taller.
- The whole list row is the tap target; a secondary action (call) gets its own 48px button at the end.
- The mic is 80px on the voice screen and 60px in the tab bar.

## Components (`client/src/components/ui/`)

| Component | Notes |
|---|---|
| `Button`, `ButtonLink` | Variants `primary`, `secondary`, `ghost`, `danger`, `voice`. Sizes `md` (48px) and `lg` (56px). `icon` prop takes a Lucide component |
| `IconButton` | Icon only, 48px, `label` required. `as="a"` for links (e.g. `tel:`) |
| `TextField` | Label (can be visually hidden), hint, error, leading icon. 48px high, 17px text (no zoom on Android) |
| `SegmentedControl` | Single-choice filter chips, scrolls sideways on narrow screens |
| `SelectField` | Native `<select>`: Android opens its own large picker, so there's no typing. Used for customer and product in the sale form |
| `Panel` | The bordered surface. Use for a group, not for every item |
| `List`, `ListRow` | Divided list. `to` for navigation (shows a chevron), `onSelect` for an action, `action` for a trailing control |
| `Badge` | Status tag: `neutral`, `brand`, `success`, `danger`, `warning` |
| `Amount` | Rupees with tone and optional sign |
| `Sheet` | Native `<dialog>`: bottom sheet on phones, centred from `md`. Esc and backdrop tap close it |
| `Section` | Heading with an optional "see all" link |
| `LoadingState`, `ErrorState`, `EmptyState` | Every data screen uses all three. ErrorState tells "can't reach server" apart from other errors and always offers a retry |

## Icons

Lucide, 20–22px in lists and nav, `strokeWidth` 2 (2.4 when active or on the mic). Icons are `aria-hidden` when a text label is next to them.

Transaction types each have a fixed icon and colour (`utils/transactionTypes.js`):

| Type | Icon | Tone |
|---|---|---|
| बिक्री (sale) | ShoppingBag | brand |
| खरीद (purchase) | PackagePlus | neutral |
| भुगतान मिला (payment received) | ArrowDownLeft | success, shown with + |
| भुगतान दिया (paid supplier) | ArrowUpRight | warning, shown with − |

## Breakpoints

Pixel values, because rem in media queries ignores the 17px root.

| Name | Min width | Changes |
|---|---|---|
| default | – | Phone layout: top bar, bottom tab bar with a raised mic, one column |
| `sm` | 480px | Small grid tweaks only |
| `md` | 768px | Side navigation replaces the header and tab bar; sheets become centred dialogs |
| `lg` | 1024px | Dashboard puts "today" and balances side by side |

## Motion

Only where it carries meaning: the listening pulse on the mic, the typing dots while processing, and loading spinners. All of it is disabled under `prefers-reduced-motion`.

## Voice assistant states

These are now driven by real speech and real data (`hooks/useVoiceAssistant.js`).

| State | Conversation | Bottom area |
|---|---|---|
| Idle | Greeting, tappable example phrases; a notice if the mic can't work (unsupported browser, non-https) | Mic, typing box, link to the form |
| Listening | Live transcript (italic, caret) as Chrome hears it | Red stop button with pulse |
| Processing | Final transcript, typing dots | Mic disabled with spinner |
| Clarification | Question plus a "what I've got so far" chip row | Quick-reply buttons, mic, typing, cancel entry |
| Preview | Bill-style card from the server preview (stock before → after, balance before → after) | "सही है, सेव करें" (large), Edit (opens the form in a sheet), Cancel; compact mic + typing for corrections |
| Success | Green confirmation with the new balance and a link to the transaction | Back to idle |
| Error | Red bubble with the specific reason (permission, no speech, network, stock…) and what to do | Same as before the error; a draft is never lost |

Every assistant bubble has "फिर से सुनें" (replay, plays even when muted). The header has mute and "new conversation". Spoken and written text are always the same.
