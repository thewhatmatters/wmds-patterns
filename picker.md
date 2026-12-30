# What do I use for X?

Use this when you're building UI and need something for a job: a date picker, a combobox, a toast, a data table, a carousel, a command menu, a chart, drag and drop, forms and validation, animation. Look up the **job**, not a library name.

## The order

1. **A WMDS component** (`@thewhatmatters/wmds`) that does the job: use it with its props.
2. **A pattern in this repo** that does the job: copy it and adapt it (see `SKILL.md`).
3. **Neither: it's a WMDS gap.** Don't hand-build a one-off in the app. Tell Randy (WMDS's **report-wmds-gap** skill). Name the library WMDS already uses for that kind of job (column 3) so the missing piece gets built into WMDS on that library.
4. **A new library only as a last resort**: no WMDS component, pattern or WMDS dependency can do the job. Say which library and why, and get Randy's yes before you install it.

Plain web platform features come before any library for work that isn't UI: `Intl.DateTimeFormat` and `Intl.NumberFormat` for formatting, `URLSearchParams` for query state, the browser's built-in form checks (`required`, `type="email"`, `pattern`) for simple validation.

**Versions.** The table describes WMDS **0.6.2**, the version this repo pins (see `package.json`). An app on an older WMDS that needs a component it doesn't have upgrades (WMDS's **upgrade-wmds** skill) rather than building a copy. A row marked **needs WMDS x.y.z** names a component newer than the pin.

## Libraries WMDS already uses

From WMDS 0.6.2's `package.json` and component source. These are the libraries a gap gets built on.

| Library | How WMDS has it | What WMDS uses it for |
|---|---|---|
| `@base-ui/react` | dependency | Headless primitives: `useRender` (Button, IconButton, Badge, TextLink, Breadcrumb, Dropdown, LinkTile, Media), Tooltip, Popover, NavigationMenu (SiteNav). Base UI also ships Slider, NumberField, ContextMenu, Menubar, Toolbar, PreviewCard, ScrollArea, Autocomplete, Form and OTPField, which WMDS doesn't wrap yet: the first place to build a gap |
| `motion` (`motion/react`) | peer | All motion: enter / exit, press, sliding thumbs, sheets, toasts, carousels, scroll-linked sections. Patterns use it too |
| `@visx/visx` | peer | `Chart` and its parts (axes, scales, shapes, heatmap, tooltip) |
| `lucide-react` | peer | Every icon |
| `gsap`, `@gsap/react` | dependency | `TextSequence` only (SplitText). Not for app code: use Motion |
| `@rive-app/react-canvas` | dependency | `RiveHand` only |
| `three` | this repo only, not WMDS | `patterns/products/turntable`, `patterns/products/taken-apart`, `patterns/locations/neighbourhood-model`, `patterns/work/globe` and `patterns/footer/product-pile` only, behind a dynamic import |
| `planck` | this repo only, not WMDS | `patterns/footer/product-pile` only (Box2D: things that fall, stack and are thrown), behind a dynamic import |

"Own code" below means WMDS builds it from React and its tokens, with no library underneath (icons from lucide-react aside). "WMDS parts only" means a pattern composed from WMDS components with no library of its own.

## Worked examples

**"I need a toast after the form saves."** WMDS has `Toast`: mount one `Toaster` at the app root and call `toast.add()` after the save. Done at step 1; no Sonner, no hand-built banner.

**"I need a date picker for a booking form."** No WMDS component does it, and no pattern. If the booking is a meeting slot, `CalEmbed` holds a Cal.com embed and the date picking happens there (step 1). For a date field of your own, it's a gap (step 3): tell Randy that WMDS needs a date field. WMDS would build the field from `Input` and `Popover` (Base UI). No WMDS dependency draws a calendar grid, so the grid itself is the one place a new library might come in (step 4), and Randy decides that. Meanwhile, show dates with `Intl.DateTimeFormat`, not a date library.

**"Users need to drag to reorder a list."** No WMDS component, no pattern: a gap (step 3). Motion, which WMDS already uses, has drag gestures and `Reorder` for one list, so tell Randy and name Motion as what WMDS would build a sortable list on. Dragging between lists (a kanban board) is more than Motion's `Reorder` does; only then is a new library on the table (step 4), with that reason, and with Randy's yes.

## The table

Every WMDS 0.6.2 component and every pattern appears at least once. `npm run check` fails when a component in the pinned WMDS is missing here, or when a component that isn't in the pin has no **needs WMDS** mark.

### Actions and navigation

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| A button, or a link that looks like one | `Button` | Base UI `useRender`, Motion (press) | Six roles; `layout="row"` for settings lines |
| An icon-only button | `IconButton` | Base UI `useRender` | Needs an accessible name |
| A link inside text | `TextLink` | Base UI `useRender` | External variant |
| Two to four quick actions from one trigger | `FloatingActionButton` | Motion | |
| An overflow (kebab) menu of actions | `MoreMenu`, `Dropdown` | Own code (`Dropdown` uses Base UI `useRender`) | `Dropdown` is the shared menu panel under `Select` and `MoreMenu` |
| A right-click menu, a menubar, a toolbar | gap | Base UI ContextMenu, Menubar, Toolbar | Not wrapped by WMDS yet |
| A command menu (⌘K) | gap | Base UI Autocomplete, inside `Dialog` | WMDS has the parts (`Dialog`, `Combobox`, `Kbd`) but no command menu. Don't add cmdk |
| A keyboard shortcut hint | `Kbd` | Own code | One keycap; compose several for a chord |
| The marketing site header | `SiteNav`; `patterns/header/mobile-menu` (the default), `patterns/header/mega-menu` | Base UI NavigationMenu, Motion | Use the pattern; never two navs on a page |
| A header that shrinks to a pinned row on scroll | `StickyHeader` | Motion | For app and content pages; the site header is `SiteNav` |
| App chrome with a sidebar | `AppShell`, `NavList` | Own code | `NavList` is the sectioned side nav |
| A page title row with actions | `PageHeader` | Own code | |
| Breadcrumbs | `Breadcrumb` | Base UI `useRender` | A long path folds into a menu |
| Tabs between peer views | `Tab`; `patterns/about/year-tabs` | Motion | More overflow menu built in |
| A skip link | `SkipLink` | Own code | The first Tab stop on every page |
| Pagination | gap | Own code (planned) | WMDS 0.6.2 lists `Pagination` as planned in `docs/exports.json` |

### Overlays and feedback

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| A modal window | `Dialog`; `patterns/work/case-sheet` | Own code, Motion | Focus trap, scroll lock, Escape; `size="full"` for detail views |
| A confirmation that blocks ("Delete this?") | `AlertDialog` | Own code, Motion | Exported with `Dialog` |
| A bottom drawer or side panel that blocks the page | `Sheet` | Own code, Motion | `useSheetParam` keeps it in the URL |
| A side rail that leaves the page usable | `Panel` | Own code, Motion | No focus trap, no scroll lock |
| A small panel anchored to a trigger | `Popover` | Base UI Popover | A bottom sheet on phones when asked |
| A hover card / link preview | gap | Base UI PreviewCard | |
| A tooltip | `Tooltip` | Base UI Tooltip | Supplemental text only; never the only label |
| A toast / notification | `Toast` (`Toaster`, `toast.add()`) | Own code, Motion | One `Toaster` at the root |
| A celebration after a success | `Confetti` (`ConfettiProvider`, `useConfetti`) | Own code, Motion | After an async success only |
| An inline message or banner | `Notice` | Own code | Five tones; optional remembered dismiss |
| An empty list, no results, all done | `EmptyState` | Own code | |
| A loading placeholder | `Skeleton` (and `useDelayedLoading`) | Motion | Mirror the resolved layout |
| A progress bar for a long wait or upload | `Progress` | Own code | Cancel and Retry built in |
| Step N of M | `StepProgress` | Own code | |
| A status dot or task ring | `Status` | Own code | |
| A small label or count | `Badge` | Base UI `useRender` | |
| The "Start a project" intake flow | `IntakeModal`, `IntakeForm`, `IntakeConfirmation`, `SelectableCard`; `patterns/contact/sketch-page` | Own code, Motion | The modal is a shortcut to the sketch page |

### Forms

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| A text field, a multi-line field | `Input`, `TextArea`, `Field` | Own code, Motion (`Input`) | `Field` is the label and layout wrapper |
| Form validation and error messages | `Field`, `Input` status, `ErrorSummary` | Own code | Check with the browser's built-in constraints and your own code; `ErrorSummary` after a failed submit. A schema library (zod and the like) is step 4, with a reason |
| A select | `Select` | Own code (`Dropdown`) | |
| A searchable select or autocomplete | `Combobox` | Own code | Also searches a server as you type |
| A search box with filters | `Search` | Own code | |
| A checkbox, a group of them | `Checkbox`, `CheckboxGroup` | Own code | |
| One choice of several | `RadioGroup` with `Radio`, or `PillGroup` | Own code | `PillGroup` for wrapping pills |
| An on / off setting | `Switch` | Motion | Applies at once; no Save |
| A segmented control / view switch | `SegmentedControl`; `patterns/pricing/ruled-table`, `patterns/showcase/day-night` | Motion | |
| Filter chips | `Chip` | Own code | Multi, single, removable |
| A filter rail for an index page | `FilterPanel` (and `useFilterSelection`); `patterns/blog/filtered-index`, `patterns/resources/filtered-grid` | Own code | A bottom sheet on phones |
| A card grid you pick from | `SelectableCard` | Own code | |
| A one-time code (OTP) field | `CodeInput`, `ResendButton` | Own code | Base UI has OTPField; WMDS's is its own |
| A read-only value with Copy | `CopyField` | Own code | |
| A list of services to connect | `ConnectionList` | Own code | |
| A newsletter or waitlist signup | `patterns/signup/inline-field`, `patterns/footer/wordmark` | WMDS parts only | |
| A contact or quote form | `patterns/contact/sketch-page` | WMDS parts only | |
| Booking a meeting slot | `CalEmbed` | Cal.com embed (the app mounts it) | WMDS is the frame, skip link and empty state |
| A date picker, a date range, a time picker | gap | Base UI Popover + `Input` for the field | No WMDS dependency draws a calendar grid: the grid is step 4, Randy's call. Format dates with `Intl.DateTimeFormat` |
| A slider / range input | gap | Base UI Slider | One handle over a track: `patterns/timeline/print-stack` and `patterns/products/taken-apart` draw over a native range input |
| A number stepper | gap | Base UI NumberField | |
| File upload / drop zone | gap | None | Raise it; no WMDS dependency covers it |
| A rich text editor | gap | None | Step 4 if it's truly needed |

### Content and data

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| A data table | `Table` (`TableHeader`, `TableRow`, `TableCell` …); `patterns/pricing/ruled-table` | Own code | Semantic table in a scroll box. Sorting, column resizing and a data grid are a gap |
| A very long list or table (virtualization) | gap | None | Raise it before reaching for a virtualizer |
| Name and value rows | `DescriptionList` | Own code | |
| Task rows, a needs-you list | `TaskRows` | Own code | |
| An editorial index of posts or projects | `IndexList`; `patterns/journal/hover-index`, `patterns/blog/filtered-index`, `patterns/work/pinned-index` | Own code | |
| A menu or rate card | `PriceList` | Own code | |
| Pricing packages | `patterns/pricing/ruled-table` | Motion | |
| Charts (bars, rings, time series, heatmap) | `Chart` (`ChartCartesian`, `ChartRankedBars`, `ChartHeatmap` …); `patterns/stats/pinned-counter`, `patterns/testimonial/proof-cards` | visx, Motion | No recharts or Chart.js |
| A single measure in a known range | `Meter` | Own code | Sized for table cells and cards |
| A KPI / big number | `Stat`; `patterns/stats/wheel` (several figures of different kinds, one lit at a time on a wheel the visitor turns) | Own code, Motion | Trend, hero size, detail line |
| A number counting up | `patterns/stats/pinned-counter`, `patterns/testimonial/proof-cards` | Motion | No standalone component: copy from a pattern |
| A person's picture or initials | `Avatar` | Own code | Presence dot |
| A picture in a fixed-ratio frame | `Media` | Base UI `useRender` | Crop point, caption, fallback |
| Long-form article text | `Prose` | Own code | |
| A small caption over a column | `SectionCaption` | Own code | |
| A key word in a pill inside a sentence | `InlinePill`; `patterns/statement/inline-pills` | Own code | |
| A quote | `Testimonial`; `patterns/testimonial/tilted-cards`, `patterns/testimonial/portrait-stepper`, `patterns/testimonial/proof-cards` | Own code | |
| An address with directions | `MapLink`; `patterns/locations/ruled-rows` | Own code | No embedded map, by design |
| What's near a place, with the walk there | `patterns/locations/neighbourhood-model` | Motion; three | The area is data in metres; no map service |
| A scrolling log | `LogView` | Own code | |
| A code block / syntax highlighting | gap | None | `Card`'s terminal frame and `CopyField` show code, without highlighting |
| A chat window, Q and A rows, a prompt field | `ChatDock`, `ChatQa`, `PromptBar` | Own code, Motion (`ChatDock`) | |
| Expand / collapse rows | `Accordion`; `patterns/faq/grouped-index`, `patterns/services/split-index` | Own code | |
| A card | `Card`; `patterns/features/bento` | Own code | Header, body, footer; terminal frame |
| A grid of tiles, masonry | `TileGrid`, `LinkTile`; `patterns/resources/filtered-grid` | Motion (`TileGrid`), Base UI `useRender` (`LinkTile`) | |
| A carousel / row to drag or step through | `Carousel`; `patterns/logos/marquee`, `patterns/hero/phone-center`, `patterns/testimonial/tilted-cards` | Own code, Motion | Autoplay keeps Pause out of sight until focus |
| One item at a time with previous / next | `patterns/testimonial/portrait-stepper`, `patterns/stats/wheel` | Motion | |
| Numbered steps | `Steps`; `patterns/steps/stacked-cards`, `patterns/steps/pegged-line` | Own code; Motion (`pegged-line`) | |
| People | `patterns/team/ruled-grid` | WMDS parts only | |
| A history, milestones | `patterns/timeline/spine`, `patterns/about/year-tabs` | Motion (`timeline/spine`) | |
| What to expect over time, progress in photos | `patterns/timeline/print-stack` | Motion | WMDS has no Slider: the marker is a native range input |
| Services | `patterns/services/split-index`; without pictures `patterns/services/dealt-cards` (draft) | WMDS parts only; Motion (`dealt-cards`) | |
| Selected work | `patterns/work/case-sheet`, `patterns/work/pinned-index`, `patterns/work/globe` (work spread across the world, on a globe the visitor turns) | Motion; three (`globe`) | |
| Products | `patterns/products/shape-hover`, `patterns/products/turntable`, `patterns/products/taken-apart` | Motion; three (turntable and taken-apart only) | |
| A place through the day | `patterns/showcase/day-night` | Motion | |
| A photo mosaic | `patterns/gallery/zoom-grid` | Motion | |
| Features | `patterns/features/bento`, `patterns/features/live-stage` | Motion | |
| A 404 page | `patterns/notfound/particles` | WMDS parts only (the dots are a canvas) | |

### Page layout

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| A full-width section in a brand tone | `Band` | Own code | Pages start on `grid-page` |
| The page grid overlay, theme switch, dark mode | `DisplayControls`, `GridOverlay` | Own code | |
| A hero | `HeroIntro`; `patterns/hero/stage`, `patterns/hero/split`, `patterns/hero/phone-center`, `patterns/statement/inline-pills` | Own code | Start from a pattern |
| A hero image fan, an animated hand | `HeroTileStack`, `RiveHand` | Motion; Rive (`RiveHand`) | |
| A headline that reveals word by word | `TextSequence` | GSAP (SplitText) | |
| A footer | `FooterReveal`; `patterns/footer/landscape`, `patterns/footer/over-image`, `patterns/footer/product-pile`, `patterns/footer/wordmark` | Motion (`FooterReveal`); three and planck (product-pile only) | |
| A gallery that scrolls sideways as you scroll down | `ScrollHorizontal` | Motion | |
| An opening screen | `patterns/preloader/phrase` | Motion | Once per session |

### Motion and interaction

| Job | WMDS component or pattern | Library underneath | Notes and gaps |
|---|---|---|---|
| Animation in general (enter, exit, springs, layout) | WMDS motion tokens (`motionTransition`, `motionBeatSeconds` …) | Motion | Durations come from tokens. Plain CSS for a simple hover. Not GSAP in app code |
| Scroll-linked motion, pinned sections | `patterns/gallery/zoom-grid`, `patterns/features/live-stage`, `patterns/work/pinned-index`, `patterns/steps/stacked-cards`, `patterns/timeline/spine` | Motion (`useScroll`) | Always a reduced-motion version |
| Drag to scroll a row | `Carousel` | Own code, Motion | |
| Drag and drop, reorder a list | gap | Motion (drag, `Reorder`) | Between lists (kanban) is beyond Motion: step 4 with a reason |
| 3D you can turn, take apart or pick up | `patterns/products/turntable`, `patterns/products/taken-apart`, `patterns/locations/neighbourhood-model`, `patterns/work/globe`, `patterns/footer/product-pile` | three; planck for the pile | Only these patterns may use three |
| Icons | (every component) | lucide-react | Don't add a second icon set |
| Joining class names | `cn` | Own code (a one-line join) | Enough for conditional classes; variants belong in WMDS props, so no cva |
