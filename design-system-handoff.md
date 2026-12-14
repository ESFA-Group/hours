# ESFA Design System: handoff for another web app

> **For the colleague:** give this whole file to Claude and say something like
> *"Apply the design system in DESIGN_SYSTEM.md to this app. Start with tokens, fonts and the page shell, then restyle the pages one at a time. Don't change behaviour or label text."*
> It was written from the source of «سامانه تنخواه فن‌آریا» (petty cash system, NiceGUI/Quasar). The CSS below can be used as is. Section 9 explains how to use it with other stacks.

---

## 0. Instructions for Claude (read first)

You are restyling an existing app with this design system. Rules:

1. **Change only the visual layer.** Don't rename labels, routes, form field names or test selectors. Don't change business logic. If a page has tests that find elements by text, those tests must still pass.
2. **Every colour comes from a `--tk-*` token.** Don't write hex values in components. Dark mode only works because all colours go through tokens.
3. **Colour has meaning, not a name.** Components get a *tone* (`neutral | info | success | warning | danger | brand`). Never use a raw colour name such as "green" or "teal-9".
4. **Work in this order:** tokens and font (§2–3), then the page shell (§4), then shared components (§5), then each page. After each step, check that the app still runs and looks right in light and dark mode.
5. **RTL first.** The interface is Persian and right-to-left. Numbers, IBANs, card numbers, codes and usernames are shown LTR inside the RTL page (§6).
6. **Motion is small and runs once**, and always sits inside `@media (prefers-reduced-motion: no-preference)` (§7).
7. If the target app already has a component library, **restyle its components with these tokens**. Don't add a second UI library.

---

## 1. Identity in one paragraph

The colours come from the company website (ESFA, شرکت الکترونیک سازان فن آریا): **deep navy `#04283C`** for titles, the primary button, the logo tile and the hero band. **Signal red `#E12E1D`** is used sparingly for call-to-action buttons, the active-state indicator, badges, required-field asterisks and the tab underline. The decorative motif is **thin red wavy lines**: bundles of 1px curves behind the hero, the login page and the action cards. Surfaces are quiet: a light grey-blue background, white cards with a 1px border and a very soft navy-tinted shadow. The font is **Vazirmatn**. The overall feel is calm and businesslike, with a little life from micro-animations.

---

## 2. Design tokens (copy verbatim)

```css
:root {
  /* brand */
  --tk-navy: #04283c;
  --tk-navy-700: #0b3a54;
  --tk-navy-500: #1f5677;
  --tk-steel: #526b79;        /* icons, secondary */
  --tk-steel-300: #a5b4bc;    /* faint icons, empty-state icon */
  --tk-red: #e12e1d;          /* CTA / accent */
  --tk-red-600: #c42415;      /* CTA hover */
  --tk-red-soft: #fdecea;

  /* surfaces & text */
  --tk-bg: #f4f6f8;           /* page background */
  --tk-card: #ffffff;
  --tk-soft: #f1f4f6;         /* table head, row hover, inset panels */
  --tk-line: #e1e6ea;         /* all 1px borders */
  --tk-text: #14212b;
  --tk-muted: #66727c;
  --tk-head-bg: rgba(255, 255, 255, .86);  /* glass header */
  --tk-drawer-bg: #ffffff;
  --tk-nav-active: #e8eef2;
  --tk-ring: rgba(31, 86, 119, .45);       /* focus ring */

  /* semantic tones: strong + soft background */
  --tk-ok: #1b7f4b;     --tk-ok-soft: #e6f4ec;
  --tk-warn: #a35c00;   --tk-warn-soft: #fff3e0;
  --tk-info: #1f5677;   --tk-info-soft: #e7f0f6;
  --tk-danger: #b3261e; --tk-danger-soft: #fdecea;

  /* shape */
  --tk-r-sm: 6px;   /* buttons, inputs, thumbnails */
  --tk-r: 10px;     /* cards, tables, alerts */
  --tk-r-lg: 16px;  /* dialogs, hero, login card */
  --tk-shadow-1: 0 1px 2px rgba(4, 40, 60, .06), 0 1px 3px rgba(4, 40, 60, .05);
  --tk-shadow-2: 0 6px 20px rgba(4, 40, 60, .10), 0 2px 6px rgba(4, 40, 60, .06);

  /* motion */
  --tk-ease-out: cubic-bezier(.2, .8, .2, 1);
  --tk-spring: linear(0, .25 7%, .7 17%, .96 27%, 1.06 36%, 1.07 43%, 1.03 55%, .99 70%, 1);
}

/* Dark theme: put the class on <body> (Quasar uses body--dark; use your app's own dark selector) */
body.body--dark {
  --tk-bg: #0d1820;
  --tk-card: #14232d;
  --tk-soft: #1a2c38;
  --tk-line: #26394a;
  --tk-text: #e3eaee;
  --tk-muted: #9aabb6;
  --tk-head-bg: rgba(13, 24, 32, .86);
  --tk-drawer-bg: #111f28;
  --tk-nav-active: #1e3443;
  --tk-ring: rgba(143, 190, 219, .55);
  --tk-red-soft: #3a1a17;

  --tk-ok: #6fcf97;     --tk-ok-soft: #173326;
  --tk-warn: #f2b45c;   --tk-warn-soft: #3a2a12;
  --tk-info: #8fbedb;   --tk-info-soft: #16303f;
  --tk-danger: #f28b82; --tk-danger-soft: #3a1a17;
}
```

**In dark mode, navy can't be read on a dark background.** Wherever navy is used as text or as a primary-button fill, dark mode switches to `#8fbedb` (light steel-blue) with **navy text on it**. Titles (`.tk-page-title`, `.tk-brand-name`, `.tk-section-title`, the last breadcrumb) switch to `var(--tk-text)`.

### Component-library colour mapping

If the app uses a library with named theme colours (Quasar, Vuetify, MUI, Bootstrap…), set:

| Role | Light | Dark |
|---|---|---|
| primary | `#04283C` | `#8fbedb` (text on it: `#04283c`) |
| secondary | `#526B79` | `#a5b4bc` |
| accent (CTA) | `#E12E1D` | `#E12E1D` |
| positive / success | `#1B7F4B` | |
| negative / error | `#B3261E` | |
| info | `#1F5677` | |
| warning | `#E09A1E` | |
| dark surface | `#14232D` | |
| dark page | `#0D1820` | |

Also set `<meta name="theme-color" content="#04283C">`.

---

## 3. Typography

- **Font:** Vazirmatn 400 / 500 / 700, **self-hosted** (the company network can't always reach Google Fonts, and the tables break when the font fails to load). Get the woff2 files from `app/static/fonts/` of the tankhah repo, or from `https://raw.githubusercontent.com/rastikerdar/vazirmatn/master/fonts/webfonts/Vazirmatn-{Regular,Medium,Bold}.woff2`.

```css
@font-face { font-family: 'Vazirmatn'; font-weight: 400; font-display: swap; src: url('/static/fonts/Vazirmatn-Regular.woff2') format('woff2'); }
@font-face { font-family: 'Vazirmatn'; font-weight: 500; font-display: swap; src: url('/static/fonts/Vazirmatn-Medium.woff2') format('woff2'); }
@font-face { font-family: 'Vazirmatn'; font-weight: 700; font-display: swap; src: url('/static/fonts/Vazirmatn-Bold.woff2') format('woff2'); }

html { direction: rtl; }
body {
  background: var(--tk-bg); color: var(--tk-text);
  font-family: 'Vazirmatn', Tahoma, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}
/* also apply the font family to form fields, tables, buttons, tooltips, notifications and tabs of your UI library */
h1, h2, h3, .tk-title, .tk-page-title { text-wrap: balance; }
```

| Use | Size / weight | Colour |
|---|---|---|
| Page title (only when there is no header breadcrumb) `.tk-page-title` | 1.55rem / 700 | navy |
| Hero title `.tk-hero-title` | 1.45rem / 700 | white |
| Settings section title `.tk-section-title` | 1.15rem / 700 | navy |
| Card / dialog title `.tk-title` | 1.05rem / 700 | text |
| Big number on a tile `.tk-tile-value` | 1.55rem / 700 | text (tone colour when non-zero) |
| Detail amount `.tk-detail-amount` | 1.6rem / 800 | text |
| Body | 1rem / 400 | text |
| Secondary text `.tk-muted` | .85rem | muted |
| Table header | .8rem / 700 | muted on `--tk-soft` |
| Nav group label | .72rem / 700 | muted |

Buttons and tabs: **no uppercase** (`text-transform: none`), `letter-spacing: 0`, weight 500.

---

## 4. Page shell

```
┌──────────────────────────────────────────────────────────────────┐
│ [≡]  [logo] App name › Page › Sub-page          ☾  👤 Name  ⎋     │ ← glass header, 60px, sticky
├─────────────┬────────────────────────────────────────────────────┤
│  (right     │                                                    │
│   drawer,   │   content column, max-width 72rem (6xl), centred,  │
│   244px;    │   padding 16px, vertical gap 16px                  │
│   mini 64px)│                                                    │
│ GROUP LABEL │                                                    │
│ ▌● Item  [3]│ ← active item: --tk-nav-active bg, red 3px bar     │
│   ○ Item    │   on the start (right) edge, red icon              │
└─────────────┴────────────────────────────────────────────────────┘
mobile (≤640px): drawer hidden behind the [≡] button + fixed bottom nav (5 icons)
```

- **Header:** translucent (`--tk-head-bg` + `backdrop-filter: saturate(1.4) blur(10px)`), 1px bottom border, no shadow. On the start side it shows the brand mark (34px) + app name + a breadcrumb of the page title (`›` separators, last crumb navy and bold). The page title lives **in the header**, not as a separate line above the content. On the end side: theme toggle, user button (name + icon; on mobile only the icon), logout. On mobile, hide the app name and the first separator.
- **Drawer** on the **right** (the start side in RTL), 244px, collapsible to a 64px icon-only "mini" mode. Remember the choice per user. Fixed open at ≥1024px, an overlay below that. Items are grouped under small muted labels. Badges sit at the end of the item, in the accent colour. Shortcut Ctrl+Shift+S toggles it.
- **Bottom nav** (≤640px only): fixed, glass, icon-only buttons with `aria-label`. Active one is red. Add `padding-bottom: 76px` to the page so content doesn't hide behind it, and respect `env(safe-area-inset-bottom)`.
- **Content width:** normal pages `max-width: 72rem`. Wide data pages use the full width and start with the drawer in mini mode.
- **Optional floating action button** (assistant/primary action): round, red, `left: 20px; bottom: 20px`, hidden on mobile.
- **Print:** hide header, nav, FAB and anything marked `.no-print`, and force white background and black text.

```css
.tk-header { background: var(--tk-head-bg) !important; color: var(--tk-text); backdrop-filter: saturate(1.4) blur(10px);
  border-bottom: 1px solid var(--tk-line); box-shadow: none; }
.tk-brand { display: flex; align-items: center; gap: .6rem; text-decoration: none; color: inherit; cursor: pointer; }
.tk-brand-name { font-weight: 700; font-size: 1.02rem; color: var(--tk-navy); white-space: nowrap; }
.tk-brand-mark { width: 34px; height: 34px; flex: none; }
.tk-crumbs { display: flex; align-items: center; gap: .45rem; min-width: 0; overflow: hidden; }
.tk-crumb-sep { color: var(--tk-muted); font-size: 1.1rem; line-height: 1; flex: none; }
.tk-crumb { font-size: 1.02rem; font-weight: 600; color: var(--tk-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.tk-crumb.tk-crumb-last { color: var(--tk-navy); font-weight: 700; }
body.body--dark :is(.tk-brand-name, .tk-crumb.tk-crumb-last) { color: var(--tk-text); }
@media (max-width: 640px) { .tk-brand-name, .tk-crumb-first { display: none; } .tk-crumb { font-size: .95rem; } }

.tk-drawer { background: var(--tk-drawer-bg); border-left: 1px solid var(--tk-line); }
.tk-nav-group { font-size: .72rem; font-weight: 700; color: var(--tk-muted); padding: 14px 14px 4px; }
.tk-nav a, .tk-nav button { position: relative; display: flex; align-items: center; gap: 10px; width: 100%;
  border-radius: var(--tk-r-sm); padding: 6px 10px; min-height: 40px; color: var(--tk-text); }
.tk-nav .icon { color: var(--tk-steel); font-size: 1.3rem; }
.tk-nav .tk-active { background: var(--tk-nav-active); font-weight: 700; }
.tk-nav .tk-active::before { content: ""; position: absolute; right: -8px; top: 8px; bottom: 8px; width: 3px; border-radius: 3px; background: var(--tk-red); }
.tk-nav .tk-active .icon { color: var(--tk-red); }
.tk-nav .badge { margin-right: auto; }

.tk-bottom-nav { position: fixed; inset: auto 0 0 0; z-index: 2000; display: none; justify-content: space-around;
  background: var(--tk-head-bg); backdrop-filter: blur(10px); border-top: 1px solid var(--tk-line);
  padding: 4px 6px calc(4px + env(safe-area-inset-bottom)); }
.tk-bottom-nav .tk-active { color: var(--tk-red); }
@media (max-width: 640px) { .tk-bottom-nav { display: flex; } .tk-page { padding-bottom: 76px !important; } }

.tk-page-sub { color: var(--tk-muted); font-size: .9rem; }   /* one-line page description under the header */
```

### Brand assets (inline SVG)

Brand mark: a navy rounded square with one red wave and one white wave. The waves draw themselves once on load.

```html
<svg class="tk-brand-mark" viewBox="0 0 34 34" aria-hidden="true">
  <rect width="34" height="34" rx="9" fill="#04283C"/>
  <path class="tk-wave" d="M5 21 C11 11 17 27 29 14" fill="none" stroke="#E12E1D" stroke-width="2.6" stroke-linecap="round"/>
  <path class="tk-wave" d="M5 26 C12 18 18 31 29 21" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.6" stroke-linecap="round"/>
</svg>
```
```css
.tk-brand-mark .tk-wave { stroke-dasharray: 60; stroke-dashoffset: 0; }
@media (prefers-reduced-motion: no-preference) {
  .tk-brand-mark .tk-wave { animation: tk-draw 1.2s var(--tk-ease-out) both; }
  .tk-brand-mark .tk-wave + .tk-wave { animation-delay: .15s; }
}
@keyframes tk-draw { from { stroke-dashoffset: 60; } }
```
Use the same SVG, without the classes, as `favicon.svg`.

Wave bundle generator, used for the hero, the login background and `waves.svg`. It is ported from `kit.waves_svg` and the formula must be kept as is:

```js
function wavesSvg({ n = 14, width = 1200, height = 400, fit = 'none', cls = 'tk-hero-waves' } = {}) {
  const aspect = fit === 'none' ? 'none' : 'xMidYMid slice';
  let paths = '';
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(n - 1, 1);
    const y0 = height * (1 - .55 * t), c1 = height * (.1 + .8 * t), c2 = height * (1 - .75 * t), y3 = height * (.08 + .6 * t);
    paths += `<path d="M0 ${y0.toFixed(0)} C${(width * .32).toFixed(0)} ${c1.toFixed(0)} ${(width * .62).toFixed(0)} ${c2.toFixed(0)} ${width} ${y3.toFixed(0)}"/>`;
  }
  return `<svg class="${cls}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="${aspect}" aria-hidden="true">${paths}</svg>`;
}
```
Static `waves.svg`, used as a card background:
```html
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" preserveAspectRatio="none"><g fill="none" stroke="#e12e1d" stroke-opacity=".35" stroke-width="1"><path d="M0 380 C384 20 744 400 1200 80"/><path d="M0 373 C384 33 744 384 1200 89"/><path d="M0 367 C384 47 744 368 1200 99"/><path d="M0 360 C384 60 744 352 1200 108"/><path d="M0 353 C384 73 744 336 1200 117"/><path d="M0 347 C384 87 744 320 1200 127"/><path d="M0 340 C384 100 744 304 1200 136"/><path d="M0 333 C384 113 744 288 1200 145"/><path d="M0 327 C384 127 744 272 1200 155"/><path d="M0 320 C384 140 744 256 1200 164"/><path d="M0 313 C384 153 744 240 1200 173"/><path d="M0 307 C384 167 744 224 1200 183"/><path d="M0 300 C384 180 744 208 1200 192"/><path d="M0 293 C384 193 744 192 1200 201"/><path d="M0 287 C384 207 744 176 1200 211"/><path d="M0 280 C384 220 744 160 1200 220"/></g></svg>
```

---

## 5. Components

Each component has a structure and CSS. **Tones** are applied with a class that sets `--tone`/`--tone-soft`:

```css
.tk-tone-neutral { --tone: var(--tk-steel);  --tone-soft: var(--tk-soft); }
.tk-tone-info    { --tone: var(--tk-info);   --tone-soft: var(--tk-info-soft); }
.tk-tone-success { --tone: var(--tk-ok);     --tone-soft: var(--tk-ok-soft); }
.tk-tone-warning { --tone: var(--tk-warn);   --tone-soft: var(--tk-warn-soft); }
.tk-tone-danger  { --tone: var(--tk-danger); --tone-soft: var(--tk-danger-soft); }
.tk-tone-brand   { --tone: var(--tk-red);    --tone-soft: var(--tk-red-soft); }
```

### 5.1 Base surfaces: cards, buttons, inputs, tables, tabs

```css
.card, .q-card { border-radius: var(--tk-r); box-shadow: var(--tk-shadow-1); border: 1px solid var(--tk-line); background: var(--tk-card); }
.dialog .card, .q-dialog .q-card { border-radius: var(--tk-r-lg); box-shadow: var(--tk-shadow-2); border: none; }

button, .btn { border-radius: var(--tk-r-sm); letter-spacing: 0; font-weight: 500; text-transform: none; }
.btn-round { border-radius: 50%; }
/* filled buttons: tiny press feedback */
.btn-filled { transition: transform .12s var(--tk-ease-out), box-shadow .15s; }
.btn-filled:active { transform: translateY(1px) scale(.99); }

/* inputs: outlined, dense, 6px radius, border = --tk-line, 2px on focus */
.input-outlined { border-radius: var(--tk-r-sm); border: 1px solid var(--tk-line); }
.input-outlined:focus-within { border-width: 2px; border-color: var(--q-primary, var(--tk-navy)); }

.table-card { border-radius: var(--tk-r); box-shadow: var(--tk-shadow-1); border: 1px solid var(--tk-line); }
table th, table td { text-align: right; }
thead th { font-weight: 700; color: var(--tk-muted); font-size: .8rem; background: var(--tk-soft); position: sticky; top: 0; z-index: 1; }
tbody tr { transition: background-color .12s; }
tbody tr:hover { background: var(--tk-soft); }
td.wrap { white-space: normal; min-width: 14rem; }   /* description column next to no-wrap columns */

.tabs { border-bottom: 1px solid var(--tk-line); }
.tab { text-transform: none; font-weight: 500; }
.tab-indicator { height: 3px; border-radius: 3px 3px 0 0; background: var(--tk-red) !important; }

.badge { font-weight: 700; }
.chip { border-radius: 999px; }
.notification { border-radius: var(--tk-r); }
.tooltip { font-size: .78rem; border-radius: var(--tk-r-sm); background: var(--tk-navy); }

:focus-visible { outline: 2px solid var(--tk-ring); outline-offset: 2px; }
```

**Button hierarchy**

| Kind | Style | Use |
|---|---|---|
| CTA | filled **accent red**, unelevated (often `size=lg`, full width on login) | The single main action of a page: login, «ثبت», FAB |
| Primary | filled **navy**, unelevated | Normal confirm/save |
| Positive / negative | filled `positive` / `negative` | Approve / reject, delete inside a confirm dialog |
| Secondary | `outline` (navy) | Alternatives, quick-fill suggestions |
| Tertiary | `flat` | Cancel, close, row actions, icon buttons (`flat round dense`) |

At most **one** red CTA per view. «انصراف» is always flat, on the start side of the confirm button. Action rows are aligned to the end (`justify-end`). On mobile (≤640px), action buttons and form fields go full width.

**Forms:** all fields `outlined dense`. Numeric/LTR fields add `dir=ltr`. Required fields get a red asterisk via CSS, not in the label text:
```css
.tk-req label::after, .tk-req-label::after { content: " *"; color: var(--tk-red); font-weight: 700; }
```
Put a note below the form: «* فیلدهای ستاره‌دار اجباری‌اند.»

**Two-column form with a preview** (fields on the right, image/document on the left, sticky). Below 1024px it becomes one column and the aside is hidden:
```css
.tk-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; width: 100%; align-items: start; }
.tk-split-aside { display: none !important; }
@media (min-width: 1024px) {
  .tk-split { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); }
  .tk-split-aside { display: flex !important; position: sticky; top: 76px; }
}
```

### 5.2 Section card (titled card)

```html
<div class="card tk-section">
  <div class="tk-section-head"><i class="icon">attach_file</i><span class="tk-title">مدارک</span></div>
  <div class="tk-section-body">…</div>
</div>
```
```css
.tk-section { width: 100%; padding: 0; overflow: hidden; }
.tk-section-head { display: flex; align-items: center; gap: .6rem; padding: 12px 16px; border-bottom: 1px solid var(--tk-line); }
.tk-section-head .icon { color: var(--tk-steel); }
.tk-section-body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
```
Settings-style variant: the icon sits in a red-soft rounded square and the title is navy 1.15rem.
```css
.tk-section-icon { color: var(--tk-red); background: var(--tk-red-soft); border-radius: 12px; padding: 8px; }
body.body--dark .tk-section-icon { background: rgba(225, 46, 29, .14); }
.tk-section-title { font-size: 1.15rem; font-weight: 700; color: var(--tk-navy); }
.tk-section-actions { padding: 10px 12px; border-radius: 10px; background: var(--tk-soft); border: 1px dashed var(--tk-line); }
.tk-savebar { width: 100%; margin-top: 12px; padding: 10px 16px; background: var(--tk-card); border: 1px solid var(--tk-line); border-radius: 12px; } /* in flow, not sticky */
```

### 5.3 Hero band (top of the dashboard)

A navy gradient band with red waves that draw on load, a greeting and the date.
```html
<div class="tk-hero">  <!-- + wavesSvg({n:18, width:1200, height:260, fit:'slice'}) -->
  <div class="tk-hero-title">سلام، نام کاربر</div>
  <div class="tk-hero-sub">شنبه ۲۴ آذر ۱۴۰۵</div>
</div>
```
```css
.tk-hero { position: relative; overflow: hidden; width: 100%; border-radius: var(--tk-r-lg); padding: 22px 24px; color: #fff;
  background: linear-gradient(120deg, var(--tk-navy) 0%, var(--tk-navy-700) 55%, var(--tk-navy-500) 100%); }
.tk-hero .tk-hero-waves { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; opacity: .55; }
.tk-hero .tk-hero-waves path { fill: none; stroke: #ff6a5c; stroke-width: 1; vector-effect: non-scaling-stroke; }
@media (prefers-reduced-motion: no-preference) {
  .tk-hero .tk-hero-waves path { stroke-dasharray: 1400; animation: tk-wave-draw 2.4s var(--tk-ease-out) both; }
  .tk-hero .tk-hero-waves path:nth-child(2n) { animation-delay: .12s; }
  .tk-hero .tk-hero-waves path:nth-child(3n) { animation-delay: .24s; }
}
@keyframes tk-wave-draw { from { stroke-dashoffset: 1400; } }
.tk-hero-title { font-size: 1.45rem; font-weight: 700; position: relative; }
.tk-hero-sub { opacity: .8; position: relative; }
```

### 5.4 Action cards ("what do you want to do?")

Large clickable cards with a navy icon tile (red for the CTA card), title and subtitle, a back-arrow at the end and faint red waves behind. Use 1–3 of them below the hero.
```html
<div class="card tk-action tk-cta" role="link" tabindex="0">
  <div class="tk-action-icon"><i class="icon">receipt_long</i></div>
  <div><div class="tk-title">هزینه جدید</div><div class="tk-muted">از تنخواه پرداخت کرده‌ام</div></div>
  <i class="icon tk-arrow">arrow_back</i>
</div>
```
```css
.tk-actions-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr)); gap: 12px; width: 100%; }
.tk-action { position: relative; display: flex; align-items: center; gap: 14px; padding: 18px; cursor: pointer; overflow: hidden;
  transition: transform .2s var(--tk-ease-out), box-shadow .2s, border-color .2s; }
.tk-action::after { content: ""; position: absolute; inset: auto -10% -40% -10%; height: 90%; pointer-events: none;
  background: url("/static/img/waves.svg") center / cover no-repeat; opacity: .35; transition: opacity .3s, translate .6s var(--tk-ease-out); }
.tk-action:hover { transform: translateY(-2px); box-shadow: var(--tk-shadow-2); border-color: var(--tk-red); }
.tk-action:hover::after { opacity: .7; translate: -12px 0; }
.tk-action-icon { width: 52px; height: 52px; border-radius: 14px; display: grid; place-items: center; flex: none; background: var(--tk-navy); color: #fff; }
.tk-action.tk-cta .tk-action-icon { background: var(--tk-red); }
.tk-action .tk-arrow { margin-right: auto; color: var(--tk-muted); transition: translate .2s var(--tk-ease-out); }
.tk-action:hover .tk-arrow { translate: -4px 0; color: var(--tk-red); }
```

### 5.5 Stat tiles (KPI counters)

A clickable tile with a toned icon square, a big number and a label. Clicking it **opens the list filtered to exactly those rows**. A non-zero value takes the tone colour (`data-hot="1"`). Tiles pop in one after another using `--i`.
```html
<div class="tk-tiles">
  <div class="card tk-tile tk-tone-warning" data-hot="1" style="--i:0" role="link" tabindex="0">
    <div class="tk-tile-icon"><i class="icon">task_alt</i></div>
    <div><div class="tk-tile-value num">۳</div><div class="tk-tile-label">منتظر تایید شما</div></div>
  </div>
</div>
```
```css
.tk-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr)); gap: 12px; width: 100%; }
.tk-tile { position: relative; display: flex; align-items: center; gap: 12px; padding: 14px 16px; cursor: pointer; overflow: hidden;
  transition: transform .2s var(--tk-ease-out), box-shadow .2s, border-color .2s; }
.tk-tile:hover { transform: translateY(-2px); box-shadow: var(--tk-shadow-2); border-color: transparent; }
.tk-tile-icon { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; flex: none;
  background: var(--tone-soft, var(--tk-soft)); color: var(--tone, var(--tk-steel)); }
.tk-tile-value { font-size: 1.55rem; font-weight: 700; line-height: 1.2; color: var(--tk-text); }
.tk-tile-label { color: var(--tk-muted); font-size: .83rem; }
.tk-tile[data-hot="1"] .tk-tile-value { color: var(--tone); }
@media (prefers-reduced-motion: no-preference) {
  .tk-tiles > * { animation: tk-pop .45s var(--tk-spring) both; animation-delay: calc(var(--i, 0) * 40ms); }
}
@keyframes tk-pop { from { opacity: 0; scale: .96; } }
```

### 5.6 Alert (in-page message that stays on screen)

Use it instead of a toast for anything the user must read: results after a redirect ("flash"), warnings and filter banners.
```css
.tk-alert { width: 100%; display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border-radius: var(--tk-r);
  background: var(--tone-soft); color: var(--tk-text); border: 1px solid color-mix(in srgb, var(--tone) 25%, transparent); }
.tk-alert > .icon { color: var(--tone); }
@media (prefers-reduced-motion: no-preference) { .tk-alert { animation: tk-slide-in .35s var(--tk-ease-out) both; } }
@keyframes tk-slide-in { from { opacity: 0; translate: 0 -6px; } }
```
Structure: `icon · text (flex:1) · optional close button (flat round small)`.

**Filter banner pattern:** when the user arrives from a badge or tile, show a warning-tone alert: «نشان «۳» روی این تب برای همین ردیف‌هاست: …» with a flat «نمایش همه» button that clears the filter.

### 5.7 Callout (smaller inline note)

```css
.tk-callout { display: flex; align-items: flex-start; gap: 8px; padding: 8px 12px; border-radius: 10px; font-size: .9rem; }
.tk-callout-warn   { background: var(--tk-warn-soft);   color: var(--tk-warn); }
.tk-callout-info   { background: var(--tk-info-soft);   color: var(--tk-info); }
.tk-callout-danger { background: var(--tk-danger-soft); color: var(--tk-danger); }
.tk-callout-ok     { background: var(--tk-ok-soft);     color: var(--tk-ok); }
.tk-quote { padding: 8px 12px; border-inline-start: 3px solid var(--tk-info); background: var(--tk-soft); border-radius: 6px; white-space: pre-wrap; }
```
Default icons: warn `warning_amber`, info `info`, danger `error_outline`, ok `check_circle`.

### 5.8 Status pill

A pill with a coloured dot, the tone colour on a soft background.
```css
.tk-status { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px;
  font-size: .78rem; font-weight: 500; background: var(--tone-soft); color: var(--tone); white-space: nowrap; }
.tk-status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
```
Map every status to a tone in one place (a dict or enum with `LABELS` and `TONES`). Pages never choose colours themselves.

### 5.9 Empty state

```css
.tk-empty { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 28px 12px; color: var(--tk-muted); text-align: center; }
.tk-empty .icon { font-size: 2.6rem; color: var(--tk-steel-300); }
```
Use it with an icon (default `inbox`) and one sentence, e.g. «موردی نیست.». Every list must have one.

### 5.10 Detail page kit (viewing one record)

A detail page should answer three things at a glance: **how much, where it stands, and who acts next.**

1. **Amount hero:** big amount + toman in words underneath, with the status badge and small outline chips on the end side.
2. **Steps bar:** done / current / todo / failed.
3. **Facts grid:** a two-column label/value grid. Empty values are skipped.
4. **Copy row:** an LTR value (IBAN, card number) with a copy button.

```css
.tk-detail-hero { padding: 12px 14px; border-radius: 12px; background: var(--tk-soft); border: 1px solid var(--tk-line); }
.tk-detail-amount { font-size: 1.6rem; font-weight: 800; letter-spacing: -.01em; line-height: 1.2; }
.tk-detail-status { font-size: .8rem; padding: 4px 10px; }

.tk-steps { display: flex; align-items: center; gap: 6px; padding: 4px 2px; overflow-x: auto; }
.tk-step { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.tk-step-line { flex: 1 1 24px; min-width: 16px; height: 2px; background: var(--tk-line); border-radius: 2px; }
.tk-step-done .icon { color: var(--tk-ok); }          /* check_circle */
.tk-step-current .icon { color: var(--tk-info); }     /* radio_button_checked, title bold */
.tk-step-current .title { font-weight: 700; }
.tk-step-todo { opacity: .55; }                       /* radio_button_unchecked */
.tk-step-failed .icon { color: var(--tk-danger); }    /* cancel */

.tk-facts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; align-items: baseline; }
.tk-facts-k { color: var(--tk-muted); font-size: .82rem; white-space: nowrap; }
.tk-facts-v { overflow-wrap: anywhere; }
@media (max-width: 480px) { .tk-facts { grid-template-columns: 1fr; gap: 0; } .tk-facts-v { margin-bottom: 6px; } }
```

### 5.11 Loading and AI states

```css
.tk-skeleton { border-radius: var(--tk-r-sm); min-height: 14px;
  background: linear-gradient(90deg, var(--tk-soft) 0%, var(--tk-line) 50%, var(--tk-soft) 100%); background-size: 200% 100%; }
@media (prefers-reduced-motion: no-preference) { .tk-skeleton { animation: tk-shimmer 1.3s linear infinite; } }
@keyframes tk-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
```
- Skeleton: 3 lines with widths 100%, 82%, 64%.
- For short waits, use an inline spinner + text in the primary colour (not a blocking overlay), so the user can keep filling the form.
- For a 5–30s network call, use a toast with a spinner that is dismissed in a `finally` block.
- **A field filled by AI** gets a faint red ring and tint plus a small «از رسید» badge with a sparkle icon. If the AI was unsure, use the warning tone instead:
```css
.tk-ai-filled .field-control { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tk-red) 45%, transparent);
  background: color-mix(in srgb, var(--tk-red-soft) 55%, transparent); }
.tk-ai-filled.tk-ai-unsure .field-control { box-shadow: inset 0 0 0 1px var(--tk-warn); background: var(--tk-warn-soft); }
.tk-ai-badge { display: inline-flex; align-items: center; gap: 4px; font-size: .72rem; font-weight: 700;
  color: var(--tk-red); background: var(--tk-red-soft); border-radius: 999px; padding: 1px 8px; }
```

### 5.12 Dialogs

- **Confirm before anything irreversible** (delete, cancel, reject). Layout: a coloured icon (`warning`, negative colour) + the question as `.tk-title`, then an optional muted detail line, then actions on the end side: flat «انصراف» and the filled confirm button in the action's colour. Width 420px, full width on mobile. Esc or a click outside means "no".
- When a reason is required (e.g. rejection), add a text field and keep the confirm button disabled until it has text.

### 5.13 Login page

Centred: the brand mark (48px) + app name (navy, 2xl bold) + company name (muted), then a card (`max 400px`, radius `--tk-r-lg`, `--tk-shadow-2`, no border) with outlined LTR username (autofocus) and password fields, and a **full-width red CTA** «ورود» at `size=lg`. Enter submits. The background is a soft red radial glow from the top corner plus a full-screen wave bundle (`wavesSvg({n:22, height:700})`) at 28% opacity, drawn once. A theme toggle sits under the card.
```css
.tk-login-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background: radial-gradient(1200px 500px at 85% -10%, #fbe3e0 0%, transparent 60%), var(--tk-bg); }
body.body--dark .tk-login-bg { background: radial-gradient(1200px 500px at 85% -10%, #2a1715 0%, transparent 60%), var(--tk-bg); }
.tk-login-bg svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.tk-login-bg path { fill: none; stroke: var(--tk-red); stroke-opacity: .28; stroke-width: 1; vector-effect: non-scaling-stroke; }
@media (prefers-reduced-motion: no-preference) { .tk-login-bg path { stroke-dasharray: 2400; animation: tk-login-draw 3s var(--tk-ease-out) both; } }
@keyframes tk-login-draw { from { stroke-dashoffset: 2400; } }
.tk-login-card { position: relative; z-index: 1; width: min(400px, calc(100vw - 32px)); padding: 28px; border-radius: var(--tk-r-lg); box-shadow: var(--tk-shadow-2); border: none; }
```

### 5.14 Chat (only if the app has an assistant)

```css
.tk-bubble { max-width: 88%; padding: 10px 12px; border-radius: 14px; white-space: pre-wrap; line-height: 1.7; }
.tk-bubble.me { align-self: flex-start; background: var(--tk-navy); color: #fff; border-bottom-right-radius: 4px; }
.tk-bubble.ai { align-self: flex-end; background: var(--tk-soft); border-bottom-left-radius: 4px; }
.tk-typing { display: inline-flex; gap: 4px; padding: 12px; }
.tk-typing span { width: 7px; height: 7px; border-radius: 50%; background: var(--tk-steel-300); }
@media (prefers-reduced-motion: no-preference) {
  .tk-bubble { animation: tk-rise .3s var(--tk-ease-out) both; }
  .tk-typing span { animation: tk-bounce 1s ease-in-out infinite; }
  .tk-typing span:nth-child(2) { animation-delay: .15s; } .tk-typing span:nth-child(3) { animation-delay: .3s; }
}
@keyframes tk-bounce { 50% { translate: 0 -4px; opacity: .5; } }
.tk-composer { padding: 10px; border-radius: var(--tk-r); background: var(--tk-soft); border: 1px solid var(--tk-steel-300); }
.tk-composer:focus-within { border-color: var(--tk-navy-500); box-shadow: 0 0 0 3px var(--tk-ring); }
.tk-example { background: transparent; color: var(--tk-muted); border: 1px dashed var(--tk-line); font-size: .8rem; } /* example prompts: text, not buttons */
```

### 5.15 Small helpers

```css
.ltr { direction: ltr; text-align: left; }
.num { font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: embed; }
.tk-muted { color: var(--tk-muted); font-size: .85rem; }
.tk-chip { cursor: pointer; transition: filter .15s, transform .15s var(--tk-ease-out); }  /* quick-pick chips: outline, dense */
.tk-chip:hover { filter: brightness(.96); } .tk-chip:active { transform: scale(.97); }
body.body--dark .tk-chip:hover { filter: brightness(1.25); }
.tk-thumb { width: 44px; height: 44px; object-fit: cover; border-radius: var(--tk-r-sm); border: 1px solid var(--tk-line); cursor: pointer; background: var(--tk-soft); }
.tk-thumb.tk-on { outline: 2px solid var(--tk-red); outline-offset: 1px; }
.tk-kbd { font-size: .7rem; opacity: .75; direction: ltr; font-family: ui-monospace, Consolas, monospace; }
.tk-download { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px;
  border: 1px solid var(--tk-navy-500); color: var(--tk-text); text-decoration: none; font-size: .9rem; }
.tk-download:hover { background: var(--tk-soft); }
```

---

## 6. Content conventions (RTL, numbers, money, dates)

- All user-facing text is in **Persian**. Use the ZWNJ (نیم‌فاصله) correctly: «هزینه‌ها», «می‌شود».
- **LTR islands:** amounts, IBAN/شبا, card numbers, account codes, usernames, dates in inputs, URLs and env names all get `dir="ltr"` / `.num`. Labels stay RTL.
- **Money:** always show rial with thousands separators (`585,000`) **plus** toman underneath in muted caption text (`۵۸٬۵۰۰ تومان`). In forms, the amount field re-formats as you type, and the toman equivalent in words appears as the field hint. Use **one** shared formatting helper and never format inline. Table amount cells are `no-wrap`, tabular numbers, with the toman line underneath.
- **Dates:** Jalali `YYYY/MM/DD`, a Persian calendar picker in the field's append slot, ↑/↓ keys move the year/month/day part under the cursor. Optional «روز قبل / روز بعد» chevrons.
- **Lists:** dated lists sort **newest first**, and page/sort survive a refresh of the table. Every list has an empty state. Keep columns few; move secondary info into a detail view or an icon with a tooltip.
- **Badges** in nav show counts in the accent colour. Clicking a badge opens the filtered view of exactly those rows, and the tooltip says what is counted.
- **Messages:** short success → toast. Anything that must be read after navigation → store it in the session and show it as an alert on the next page (a toast just before a redirect gets lost). Errors from the server → negative toast, `multi_line`.

---

## 7. Motion

All motion sits inside `@media (prefers-reduced-motion: no-preference)` and runs **once**. Only loaders loop.

| Where | What | Timing |
|---|---|---|
| Page content | each top-level child rises 8px and fades in, staggered 30ms (max 120ms) | `.38s var(--tk-ease-out)` |
| Page change | cross-document view transition: old fades out, new fades in and rises 6px. Header and drawer keep their own `view-transition-name` so they don't flash | .18s / .26s |
| Tiles, FAB | pop from scale .96 with the spring curve, staggered 40ms | `.45s var(--tk-spring)` |
| Cards hover | lift 2px + `--tk-shadow-2` | .2s |
| Filled button press | down 1px, scale .99 | .12s |
| Alerts | slide down 6px + fade | .35s |
| Wave decorations | stroke draws itself (`stroke-dashoffset`) | 1.2–3s |
| AI-filled field | one red inner glow | 1.1s |

```css
@media (prefers-reduced-motion: no-preference) {
  .tk-page > * { animation: tk-rise .38s var(--tk-ease-out) both; }
  .tk-page > *:nth-child(2) { animation-delay: .03s; }
  .tk-page > *:nth-child(3) { animation-delay: .06s; }
  .tk-page > *:nth-child(4) { animation-delay: .09s; }
  .tk-page > *:nth-child(n+5) { animation-delay: .12s; }
  @view-transition { navigation: auto; }
  ::view-transition-old(root) { animation: .18s ease-in both tk-fade-out; }
  ::view-transition-new(root) { animation: .26s var(--tk-ease-out) both tk-fade-in; }
}
@keyframes tk-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes tk-fade-out { to { opacity: 0; } }
@keyframes tk-fade-in { from { opacity: 0; translate: 0 6px; } }
.tk-header { view-transition-name: tk-header; }
.tk-drawer { view-transition-name: tk-drawer; }
```

---

## 8. Dark mode and accessibility

- The theme is stored **per user** (server-side or in local storage) and applied **before first paint**: an inline `<script>` in `<head>` sets the dark class/flag, and an inline style sets the dark background, so pages never flash white.
- Toggle: a round flat icon button in the header (`dark_mode` / `light_mode` icon), tooltip «تم روشن / تاریک».
- If you use a utility framework's light backgrounds (e.g. `bg-green-1`, `bg-amber-1`), remap them in dark mode to the matching `--tk-*-soft` token with `--tk-text`. Otherwise you get white text on light cards.
- Print is always light.
- Focus: a visible `:focus-visible` ring in `--tk-ring` on everything. Clickable cards get `role="link" tabindex="0"` and respond to Enter.
- Icon-only buttons always have an `aria-label` and a tooltip.
- Don't give two widgets on one page the same visible label.

---

## 9. Applying it to a given stack

**Quasar / NiceGUI (same as the source):** load the stylesheet in the page head (add a cache-busting `?v=<mtime>`), then `ui.colors(primary="#04283C", secondary="#526B79", accent="#E12E1D", positive="#1B7F4B", negative="#B3261E", info="#1F5677", warning="#E09A1E", dark="#14232D", dark_page="#0D1820")`. In the dark block, also override `--q-primary: #8fbedb !important; --q-secondary: #a5b4bc !important;` and `body.body--dark .q-btn.bg-primary, body.body--dark .q-btn.bg-primary .q-icon { color: #04283c !important; }`. Target Quasar classes in §5.1: `.q-card`, `.q-btn`, `.q-field--outlined .q-field__control`, `.q-table__card`, `.q-table thead th`, `.q-tab__indicator`, `.q-tooltip`, `.q-notification`, `.q-badge`, `.q-chip`. In RTL, fix the field label with `.q-field__label { right: 0; left: auto; }`. Use `ui.left_drawer` (Quasar mirrors it to the right in RTL) with `width=244 mini-width=64 breakpoint=1023 show-if-above`. The header is `ui.header().props("height-hint=60")`. Icons are Material Icons. If you can get the tankhah repo, copy `app/static/css/tankhah.css`, `app/ui/kit.py`, `app/ui/detail_kit.py` and the `frame()` / `apply_head()` / `theme_button()` parts of `app/ui/layout.py` directly. That is faster than rebuilding them.

**React / Vue + a component library (MUI, Vuetify, Ant, PrimeVue…):** put §2 tokens in a global CSS file. Map the theme palette from the table in §2, and set the library's own dark mode to the same switch. Set `direction: rtl` (MUI: `theme.direction='rtl'` + an RTL emotion cache; Vuetify: `rtl: true`). Make §5 components into small wrapper components (`<Section>`, `<StatTile>`, `<ActionCard>`, `<Hero>`, `<Alert tone>`, `<StatusPill tone>`, `<EmptyState>`, `<AmountHero>`, `<Steps>`, `<Facts>`). Use Material Symbols for icons, the same names as in this doc.

**Tailwind:** extend `theme.colors` with the tokens as CSS variables (`navy: 'var(--tk-navy)'`, `line: 'var(--tk-line)'`, `ok: 'var(--tk-ok)'`, …), `borderRadius: { sm: '6px', DEFAULT: '10px', lg: '16px' }`, `boxShadow: { 1: 'var(--tk-shadow-1)', 2: 'var(--tk-shadow-2)' }`, `fontFamily.sans: ['Vazirmatn', 'Tahoma', 'sans-serif']`. Use `dir="rtl"` on `<html>`, and logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`) instead of left/right. Keep the `tk-*` component classes from §5 in a `@layer components` block.

**Plain server-rendered HTML (Django, ASP.NET Razor, Flask…):** one `tokens.css` + one `components.css` from this file, a shared layout template for §4, and partial templates/macros for each §5 component.

---

## 10. Acceptance checklist

- [ ] Vazirmatn is loaded locally, `html { direction: rtl }`, no uppercase buttons.
- [ ] No hex colour appears outside the token block (grep for `#[0-9a-f]{3,6}` in components).
- [ ] Glass header with brand mark + breadcrumb title. Right drawer with groups, red active bar, mini mode. Bottom nav on mobile.
- [ ] Dashboard: hero with drawn waves → 1–3 action cards (one red CTA) → stat tiles that open filtered lists.
- [ ] Cards: 10px radius, 1px `--tk-line` border, `--tk-shadow-1`. Dialogs 16px, `--tk-shadow-2`.
- [ ] Tables: sticky muted header on `--tk-soft`, row hover, right-aligned text, amounts LTR with the toman line, empty state, newest first.
- [ ] Forms: outlined dense fields, red asterisk via CSS, LTR numeric fields, full width on mobile.
- [ ] Statuses and alerts use tones, not colour names.
- [ ] Dark mode: no white flash, every surface readable, primary buttons light blue with navy text.
- [ ] `prefers-reduced-motion: reduce` turns off every animation.
- [ ] Keyboard: visible focus ring, clickable cards reachable with Tab and Enter, icon buttons labelled.
- [ ] Existing tests still pass, and no label text was changed.
