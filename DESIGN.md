# DESIGN.md — Market Hall

The single source of truth for the marketplace's visual identity. Every color,
font, and spacing value in the UI derives from the tokens below. If a screen
needs something this file doesn't define, this file gets updated first.

---

## The direction: "Market Hall"

A multi-seller marketplace is a **market hall** — many independent stalls under
one trusted roof. The job of the UI is to make a stranger's goods feel safe to
buy. So the identity is **mercantile, not techy**: the warmth of a well-kept
general store, the precision of a shopkeeper's ledger.

**Where the personality lives:** the identity leads on **typography and the
price tag**, the two things every market actually has — not on imagery. Products
_can_ now carry seller-uploaded photos (see "Images" below), but the design never
_depends_ on them: every product still reads as a complete "stall plate" with no
photo at all. Photos enrich; type and the hangtag carry.

**Mood:** trustworthy, warm, unhurried, a little crafted. Cohesive over flashy.

---

## Signature: the hangtag

The one element the site is remembered by. The price is not a line of text — it
is a **physical hangtag**: a small card with a _punched hole_ and a _notched
corner_, the price set in a monospace "ledger" numeral. It appears on every
catalog card and on the product page, rendered entirely in CSS (no images).

```
    catalog card                     product page
  ┌───────────────────┐
  │ Walnut cutting...  │            Walnut Cutting Board
  │ Kitchen           │            Kitchen · Oak & Co.
  │                   │
  │      ╭───○────╮   │             ╭──────○───────╮
  │      │ $42.00 │◄──┼── hangtag   │   $42.00     │ ◄── same tag,
  │      ╰───────╯    │  (notched   │              │     larger
  │ 12 in stock       │   corner)   ╰──────────────╯
  └───────────────────┘             12 in stock · ships from Oak & Co.
```

Why it earns its place: it's literally the artifact of shopping, it works with
zero product imagery, and it reuses one CSS shape across the whole app. Boldness
is spent _here_; everything around it stays quiet. Now that products can have
photos, the tag **hangs off the bottom-right corner of the cover photo** on a
catalog card — the photo is the goods, the tag is still the thing you remember.

---

## Images

Photos are supporting cast, never the lead. They sit behind the type and the
hangtag, and the design degrades gracefully to text-only.

- **Aspect & crop:** covers use a steady **4:3** frame on cards and product
  detail (`object-fit: cover`), so a wall of mismatched seller photos still reads
  as a tidy grid. Thumbnails and uploader tiles are **1:1**.
- **Placeholder:** when a product has no photo, the frame stays — a quiet stone
  panel with a mono "NO PHOTO" label — so layouts never jump or collapse.
- **Gallery (product detail):** a large cover with a thumbnail strip; the buy
  panel and its large hangtag are unchanged.
- **Uploader (seller):** an OLX-style drag-and-drop zone + "Choose files", with
  instant local previews, per-file progress, reorder (drag or arrow keys), a
  mono **COVER** badge echoing the hangtag's ledger labels, and remove.
- **Honey, sparingly:** the only accent in the image UI is the cover badge and
  the active thumbnail/drop-hover outline — consistent with "honey is jewelry."

---

## Color

A green-forward palette. Green reads as commerce, trust, and growth, and steers
us away from the default marketplace blue (and the AI-default purple). The
background is a cool **stone**, deliberately _not_ cream, so we don't land on the
overused cream + serif + terracotta look. One warm **honey** accent is the only
warm note, used sparingly on the hangtag and active states.

| Token            | Hex       | Role                                              |
| ---------------- | --------- | ------------------------------------------------- |
| `--ink`          | `#1C2A24` | Primary text — a deep green-black, not pure black |
| `--brand`        | `#1E5C45` | Pine green — brand, links, primary buttons        |
| `--brand-strong` | `#154A37` | Hover/active for brand                            |
| `--honey`        | `#D98A2B` | Accent — hangtag, active nav underline, emphasis  |
| `--paper`        | `#F1F2EE` | App background — cool stone, not cream            |
| `--surface`      | `#FFFFFF` | Cards, tables, forms                              |
| `--muted`        | `#6E776F` | Secondary text — green-grey                       |
| `--border`       | `#DCDED5` | Hairlines, dividers, card edges                   |
| `--success`      | `#2E7D52` | In stock, confirmations                           |
| `--danger`       | `#B23A2E` | Out of stock, errors                              |
| `--danger-bg`    | `#F7E7E4` | Error surface                                     |
| `--success-bg`   | `#E6F1EA` | Success surface                                   |

Green is the workhorse; honey is jewelry. If a screen looks busy, the fix is
almost always _less honey_.

---

## Typography

Three deliberate roles, none of them Inter/Roboto. All on Google Fonts.

- **Display — Fraunces.** A soft "old-style" serif with real character and
  optical sizing. Used with restraint: page titles, the brand wordmark, product
  names. Weight 500–600, slightly tightened tracking.
- **Body / UI — Hanken Grotesk.** A warm humanist grotesque. Everything
  readable: paragraphs, labels, buttons, nav. Weights 400/500/600.
- **Ledger — Spline Sans Mono.** The shopkeeper's hand. Tabular numerals on the
  hangtag, stock counts, order totals, and small uppercase data labels
  (CATEGORY, STATUS). This mono is what makes the whole thing feel like a ledger
  rather than a generic store.

### Type scale (1.250 — major third, 16px base)

| Token       | Size     | Used for                 |
| ----------- | -------- | ------------------------ |
| `--fs-xs`   | 0.75rem  | Mono data labels, badges |
| `--fs-sm`   | 0.875rem | Captions, secondary text |
| `--fs-base` | 1rem     | Body                     |
| `--fs-md`   | 1.25rem  | Card titles, lead text   |
| `--fs-lg`   | 1.563rem | Section headings         |
| `--fs-xl`   | 1.953rem | Page titles              |
| `--fs-2xl`  | 2.441rem | Hero / catalog header    |

Display uses Fraunces at `--fs-lg` and up. Mono labels are uppercase with
`letter-spacing: 0.08em`.

---

## Spacing, radius, shadow

**Spacing scale** (4px base), one set of tokens used everywhere to avoid the
cancelling-margins trap:

```
--space-1: 0.25rem   --space-4: 1rem      --space-7: 2.5rem
--space-2: 0.5rem    --space-5: 1.5rem    --space-8: 4rem
--space-3: 0.75rem   --space-6: 2rem
```

**Radius** — crisp, not pill-soft (mercantile, not playful):

```
--radius-sm: 4px     small controls, badges
--radius:    8px     cards, inputs, buttons
--radius-lg: 14px    panels, modals
```

The hangtag does **not** use these — its shape comes from a notched `clip-path`
plus the punched-hole pseudo-element, so it always reads as a tag.

**Shadow** — soft and paper-like, never glossy:

```
--shadow-sm: 0 1px 2px rgba(28,42,36,0.06)
--shadow:    0 6px 20px rgba(28,42,36,0.08)   card hover
```

---

## Layout & components

- **Container:** max-width 1080px, `--space-5` side padding, centered.
- **App shell:** sticky header with the Fraunces wordmark, nav (Catalog / Cart /
  Orders / Seller), a **cart count** chip on the Cart link, and a user menu
  (name · role badge · Log out). A quiet footer with the wordmark and a single
  trust line. Honey underline marks the active nav item.
- **Catalog:** responsive card grid (`minmax(220px, 1fr)`), each card a stall
  plate — a 4:3 cover photo (or placeholder) with the hangtag hanging off its
  corner, then title in Fraunces, mono CATEGORY label, stock line.
- **Product detail:** two-column on desktop (a gallery + details, and a sticky
  buy panel with the large hangtag and quantity stepper), single column on mobile.
- **Cart / checkout:** ledger-styled table, mono totals, honey "Place order" CTA.
- **Orders:** stacked receipts — mono order id + date, item lines, mono total.
- **Seller dashboard:** the shopkeeper's side — product list with inline edit,
  same tag language.
- **Auth:** narrow centered card on the stone background, wordmark above.
- **States:** loading (quiet skeleton/line), empty (dashed panel with one clear
  action), error (danger surface, never an apology), success (success surface).

### Quality floor (not optional)

Responsive to mobile · visible keyboard focus (honey 2px outline) · honors
`prefers-reduced-motion` · color contrast ≥ WCAG AA for text.

---

## Voice

Plain, active, shopkeeper-calm. Buttons say what happens: "Add to cart," "Place
order," "Save product." Empty states invite ("Your cart is empty — browse the
catalog"). Errors state the problem and the fix, no "Oops." Sentence case
everywhere except mono data labels (uppercase).
