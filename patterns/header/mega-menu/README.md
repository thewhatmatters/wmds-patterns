# Header — Mega Menu

status: approved

After Abatable's header (details.so, https://www.details.so/inspo/abatable-db6003): "Solutions" opens a panel under the bar with columns of links, and "Resources" adds a featured card beside its links. Only the structure is taken. WMDS `SiteNav` already carries the mega menu (`SiteNav.Menu`, `MenuSection`, `MenuLink`, `MenuLinkGrid`, `Featured`); this pattern is the shape an agent copies to wire it: the items as data, the phone menu built from the same data, the hover timing set to the Header rule.
**File:** `HeaderMegaMenu.tsx` (copy it). **Example:** `example.tsx`, a web studio's header over a placeholder page tall enough to scroll.

| Light (Resources open) | Dark (Resources open) | Mobile (390, menu open) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button, SiteNav } from "@thewhatmatters/wmds";
import { HeaderMegaMenu } from "./HeaderMegaMenu";

<HeaderMegaMenu
  brand={<SiteNav.Brand href="/">Name</SiteNav.Brand>}
  items={[
    {
      label: "Services",
      sections: [
        { label: "Websites", pages: [{ label: "Web design", href: "/web-design" }, { label: "Rebuilds", href: "/rebuilds" }] },
        { label: "Brand", pages: [{ label: "Logos and identity", href: "/identity" }] },
      ],
    },
    { label: "Work", href: "/work" },
    { label: "Pricing", href: "/pricing" },
  ]}
  action={<Button role="primary" size="sm" render={<a href="/start" />}>Start a project</Button>}
  menuAction={<Button role="primary" size="lg" render={<a href="/start" />}>Start a project</Button>}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `brand` | ReactNode | WMDS `SiteNav.Brand`: the wordmark link |
| `items` | array | 3–6 in all. A link is `{ label, href, current? }`; a menu is `{ label, sections, featured? }`. One or two menus at most, and never a menu inside a menu |
| `action` | ReactNode | The bar's main button, WMDS `Button size="sm"` |
| `menuAction` | ReactNode | The same action, `size="lg"`, full width at the bottom of the phone menu |
| `secondary` | ReactNode | Optional: a quiet link beside the action on desktop (Sign in) |
| `placement` | `"fixed"` \| `"inline"` | `fixed` (default): page chrome, then the floating compact bar on scroll |

A menu's `sections` are `{ label, pages: [{ label, href, icon? }], span?, grid? }` (`span` 1–3 tracks; `grid` lays the links in two columns for a wide column) and `featured` is `{ label, media, title, description?, href, linkLabel? }`; `media` is a picture with `alt`.

## Behaviour (all WMDS `SiteNav`, set to the Header rule)

- **Opening:** click, tap or Enter on the trigger opens the panel; the pointer opens it after 0.1s and the panel closes 0.5s after the pointer leaves, so a diagonal move toward it doesn't lose it (rule N4). Escape closes it and focus returns to the trigger; Tab moves into the panel's first link.
- **Two levels only:** a link, or a menu of links. Deeper structure belongs on its own page.
- **Current page:** a plain link takes the selected fill and `aria-current="page"`.
- **Phones:** the same pages in the full-height menu under the bar, each menu's links under its name as a caption, the action pinned at the bottom (a menu's featured card isn't shown on phones). Scrolled: the compact floating bar.

## Motion

None of its own: WMDS draws the panel's open and close and the scrim over the page. The pattern adds no animation.

## Adapt it

- **A studio's header.** "Copy the Header — Mega Menu pattern: Services opens columns (Websites, Brand) and Resources adds a featured post; Work and Pricing are plain links."
- Keep each column to about six links; two columns usually do, three at the most.
- Use the featured card for one thing worth a visitor's first click (the latest post, a seasonal offer), with a real picture and `alt`.
- With fewer than about six pages, use Header — Mobile Menu instead.

## Spacing

All set by WMDS `SiteNav`: the bar's height and its page margin, the panel's padding and column gaps, 56px rows in the phone menu.

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses `SiteNav` and its `Menu`, `MenuSection`, `MenuLink`, `MenuLinkGrid`, `Featured`.

- **WMDS-GAP: links have no description line.** Abatable's rows have a title and a one-line description under it; `SiteNav.MenuLink` takes a label only (and an icon).
- **WMDS-GAP #45: no sub-pages in the phone menu.** The menu's links are flattened under a caption instead of a row that opens its own list with a back row (rule N8).
