/**
 * Hero — Phone Center (wmds-patterns, draft). Copy this file into your app and edit it freely.
 * A centred hero for an app: eyebrow, headline, subhead and a CTA row, then a wide photo or video that
 * fades out at its edges, with an iPhone frame over its centre. The media shows through the phone's
 * glass screen; an optional caption sits on the screen. With `device="browser"` (or `"auto"`: a browser from md up,
 * the phone below) the device holds a screen of its own, like a site reel, over an optional backdrop.
 * Built only from @thewhatmatters/wmds parts.
 * Your Tailwind must scan this file (it does if it sits in your app's source folders).
 */
import { useEffect, useId, useRef, type ReactElement, type ReactNode } from "react";
import { Badge, cn } from "@thewhatmatters/wmds";

/** `phone`: the iPhone frame. `browser`: a browser window. `auto`: the browser from md up and the phone below md. */
export type HeroDevice = "phone" | "browser" | "auto";

export interface HeroPhoneCenterProps {
  /** Slot, optional: a nav above the hero. Leave it empty when the page already has a nav (the usual case). */
  nav?: ReactNode;
  /** A short line above the headline, shown as a pill. */
  eyebrow?: ReactNode;
  /** Where the eyebrow links. With it, an outlined pill link with a trailing arrow; without it, a plain `type-eyebrow` label (Eyebrow E10). */
  eyebrowHref?: string;
  /** Slot, optional: a small icon at the start of the eyebrow pill (a Lucide icon or a 16px SVG). */
  eyebrowIcon?: ReactElement;
  /** The page's only H1. Static: animate it in your page if you want. */
  headline: ReactNode;
  subhead?: ReactNode;
  /** Slot, optional: the CTA row (buttons, links, app-store badges). */
  actions?: ReactNode;
  /** Slot, optional: a still row of client names or logos under the CTAs (it wraps on phones). */
  logos?: ReactNode;
  /** The device in the middle. Default `phone`. */
  device?: HeroDevice;
  /** The browser's address pill, e.g. `whatmatters.so/work` (browser and auto only). */
  address?: string;
  /**
   * Slot: the picture behind the phone, usually a decorative `<img alt="">`; it's cropped to fill the
   * stage. For a video use `video` instead: muted, looping, no controls.
   */
  media?: ReactNode;
  /**
   * Slot, optional: something decorative behind the device (an ASCII loop, a pattern), hidden from screen readers
   * and faded at its edges like `media`. Used instead of `media` / `video`.
   */
  backdrop?: ReactNode;
  /** A looping background video (muted, no controls). Used instead of `media`. Held on its poster under reduced motion. */
  video?: { src: string; poster?: string };
  /**
   * Slot, optional: a short caption on the phone's screen over the media (about 40 characters, 3 lines
   * at most). It sits on a scrim so it stays readable over any picture. If it changes, wrap it in
   * `aria-live="polite"`.
   */
  screen?: ReactNode;
  /**
   * Slot, optional: a full app screen on the phone, edge to edge under the glass: a screenshot, a
   * recording (`<video>` 9:19.5, e.g. 1206 × 2622) or live UI. It's cropped to the screen's shape. Recordings play
   * muted and looping with no controls (Randy: no play/pause on patterns).
   */
  app?: ReactNode;
  /**
   * A looping video on the device's screen (muted, no controls, hidden from screen readers), held on its
   * poster under reduced motion. Used instead of `app`. A browser screen is 16:10; a phone screen 9:19.5.
   */
  appVideo?: { src: string; poster?: string };
  /**
   * A progressive blur along the top of the viewport: content scrolling up under it blurs and fades
   * out, like Lovi's. Static CSS (no script, no animation). Use it once per page; skip it if the page's
   * own sticky nav already covers the top edge.
   */
  edgeBlur?: boolean;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. `data-slot` marks where your
   content goes; it does nothing on a page (the gallery outlines slots with it). */

/** Full-width wrapper, so nothing scrolls sideways. */
const rootClasses = "relative w-full overflow-x-clip";
/** The section lays its content on the WMDS page grid. */
const sectionClasses = "grid-page relative !py-0";
/** Left-aligned below md, where the headline runs 3 lines at 320 (centred 3-line text reads badly; Hero R7, Headings H8); centred from md. */
const copyClasses = "relative z-10 col-span-full flex flex-col items-start pt-[calc(var(--grid-baseline)*8)] md:pt-[calc(var(--leading-base)*4)] text-left md:items-center md:text-center";
/**
 * A narrow H1, like the phone it sits over: WMDS type-display-2 (fluid 32px → 50px), kept to about 11em
 * so a short headline sets in 2–3 lines, set tight (-0.035em, line height 1.05) like a display line.
 * No hyphenation in headings (Headings H5): a long word breaks only if it would overflow.
 */
const headlineClasses =
  "type-display-2 [--text-display-2-leading:1.05] tracking-[-0.03em] min-w-0 max-w-[min(11em,100%)] text-balance [overflow-wrap:anywhere]";
/** One short line (about 40 characters). Regular weight (type-large is semibold in some WMDS versions). Headline→subhead 24. */
/** A one-line tagline: `type-lead`, muted, which the Lead rule allows only while it stays on one line at 390 (L8). */
const subheadClasses = "mt-6 max-w-[36rem] text-pretty text-muted type-lead";
/** Subhead→CTAs 32. On phones the buttons stack full width (up to 20rem); from sm they sit in a row. */
const actionsClasses =
  "mt-8 flex w-full max-w-xs flex-col items-stretch gap-3 md:w-auto md:max-w-none md:flex-row md:flex-wrap md:items-center md:justify-center";

/**
 * The stage: the media spans most of the page width and fades out on every side (a mask, so it melts
 * into the page in light and dark). The whole stage fades out at its foot, so the phone sinks into the
 * page like a fold instead of being cut.
 * The stage's mask also bounds the wide media to the stage. CTAs→stage 40 / 64 (phone / desktop).
 */
const stageClasses =
  "relative col-span-full mt-10 h-[clamp(26rem,52vw,40rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent)] lg:mt-16";
const mediaClasses =
  "absolute inset-y-0 left-1/2 w-[min(100vw,72rem)] -translate-x-1/2 " +
  "[mask-image:radial-gradient(closest-side,black_45%,transparent)] " +
  "[&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover [&>svg]:size-full";
/**
 * Behind a browser the media is bigger than the window, so it shows past the chrome (Randy, 2026-11-10): it fills the
 * stage, anchored to its top, and the browser sits lower, so the subject's head rises above the top bar. Its fade is a
 * wide oval that stays solid up to the stage's top (the phone's round fade would hide exactly the part above the bar),
 * with a short feather along the top edge.
 */
const browserMediaClasses =
  "absolute inset-y-0 left-1/2 w-full -translate-x-1/2 " +
  "[mask-image:radial-gradient(ellipse_46%_62%_at_50%_45%,black_70%,transparent),linear-gradient(to_bottom,transparent,black_1.5rem)] [mask-composite:intersect] " +
  "[&>img]:size-full [&>img]:object-cover [&>img]:object-top [&>video]:size-full [&>video]:object-cover [&>video]:object-top [&>svg]:size-full";
/** `auto`: the phone's round fade below md, the browser's bigger media from md up. */
const autoMediaClasses =
  "absolute inset-y-0 left-1/2 w-[min(100vw,72rem)] -translate-x-1/2 md:w-full " +
  "[mask-image:radial-gradient(closest-side,black_45%,transparent)] " +
  "md:[mask-image:radial-gradient(ellipse_46%_62%_at_50%_45%,black_70%,transparent),linear-gradient(to_bottom,transparent,black_1.5rem)] md:[mask-composite:intersect] " +
  "[&>img]:size-full [&>img]:object-cover md:[&>img]:object-top [&>video]:size-full [&>video]:object-cover md:[&>video]:object-top [&>svg]:size-full";
const deviceMediaClasses: Record<HeroDevice, string> = { phone: mediaClasses, browser: browserMediaClasses, auto: autoMediaClasses };
/** With media behind a browser the stage is taller by the room left above the window (64 / 96). */
const browserStageClasses =
  "relative col-span-full mt-10 h-[calc(clamp(26rem,52vw,40rem)_+_4rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent)] lg:mt-16 lg:h-[calc(clamp(26rem,52vw,40rem)_+_6rem)]";
const autoStageClasses =
  "relative col-span-full mt-10 h-[clamp(26rem,52vw,40rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent)] md:h-[calc(clamp(26rem,52vw,40rem)_+_4rem)] lg:mt-16 lg:h-[calc(clamp(26rem,52vw,40rem)_+_6rem)]";
/** The phone: centred, a little below the stage top, about 300px wide at desktop. */
const phoneClasses = "absolute top-6 left-1/2 w-[clamp(15rem,24vw,20rem)] -translate-x-1/2 lg:top-14";
/** The browser: at the stage's top (logos→browser 64 at desktop), centred, up to 1000px wide (the stage's width below that), a line border, surface corners, a soft shadow. */
const browserClasses =
  "absolute top-0 left-1/2 w-[min(100%,62.5rem)] -translate-x-1/2 overflow-hidden rounded-[var(--radius-surface)] border border-border shadow-soft-card";
/** `auto`: the phone's size and place below md, the browser's from md up. */
const autoClasses =
  "absolute top-6 left-1/2 w-[clamp(15rem,24vw,20rem)] -translate-x-1/2 md:w-[min(100%,62.5rem)] md:overflow-hidden md:rounded-[var(--radius-surface)] md:border md:border-border md:top-0 md:shadow-soft-card";
const deviceClasses: Record<HeroDevice, string> = { phone: phoneClasses, browser: browserClasses, auto: autoClasses };
/** Over media the browser sits 64 / 96 below the stage's top, so the media shows above its bar. */
const browserOverMediaClasses =
  "absolute top-16 left-1/2 w-[min(100%,62.5rem)] -translate-x-1/2 overflow-hidden rounded-[var(--radius-surface)] border border-border shadow-soft-card lg:top-24";
const autoOverMediaClasses =
  "absolute top-6 left-1/2 w-[clamp(15rem,24vw,20rem)] -translate-x-1/2 md:w-[min(100%,62.5rem)] md:overflow-hidden md:rounded-[var(--radius-surface)] md:border md:border-border md:top-16 md:shadow-soft-card lg:top-24";
const deviceOverMediaClasses: Record<HeroDevice, string> = { phone: phoneClasses, browser: browserOverMediaClasses, auto: autoOverMediaClasses };
/** Logos: under the CTAs, aligned with the copy (start on phones, centred from md). CTAs→logos 40 / 48. */
const logosClasses = "relative z-10 col-span-full mt-10 flex justify-start md:mt-12 md:justify-center";
/**
 * The screen area inside the frame (matches the SVG's screen rect: 14/390 in, radius 55/362 × 55/816, a thin bezel like a real iPhone).
 * A scrim in the page's surface colour fades down from the top, so the caption stays readable over any
 * picture in either theme.
 */
const screenClasses =
  "absolute inset-x-[3.59%] top-[1.66%] bottom-[1.66%] flex flex-col items-center overflow-hidden rounded-[15.2%/6.74%] " +
  "px-[10%] pt-[22%] text-center text-fg " +
  "before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--color-surface)_88%,transparent),transparent)]";
const screenTextClasses = "relative line-clamp-3 type-large font-normal";
/**
 * The `app` slot: the screen rect, edge to edge, under the glass (the frame SVG sits above it). A
 * see-through recording (alpha video) shows the media behind the phone through a frosted tint of the
 * page's surface colour, so the app stays the focus: `--hero-screen-tint` sets its strength (default
 * 45%; 0% for clear glass).
 */
const appClasses =
  "absolute inset-x-[3.59%] top-[1.66%] bottom-[1.66%] overflow-hidden rounded-[15.2%/6.74%] " +
  "bg-[color-mix(in_srgb,var(--color-surface)_var(--hero-screen-tint,45%),transparent)] backdrop-blur-[3px] " +
  "[&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover";
/**
 * A screen of its own (browser and auto): opaque, filled with the page's surface nudged toward the text colour
 * until the reel loads, so it reads as a screen. In the browser it's 16:10 under the chrome bar.
 */
const screenFill = "bg-[color-mix(in_srgb,var(--color-surface)_92%,var(--color-text-primary))] [&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover";
const browserScreenClasses = `relative aspect-[16/10] overflow-hidden ${screenFill}`;
const autoScreenClasses =
  `absolute inset-x-[3.59%] top-[1.66%] bottom-[1.66%] overflow-hidden rounded-[15.2%/6.74%] md:relative md:inset-auto md:aspect-[16/10] md:rounded-none ${screenFill}`;
/**
 * With a backdrop (`media`, `video` or `backdrop`), the device's screen is frosted glass, like the phone's: the
 * backdrop shows through, softened, and the featured content sits on it (Randy, 2026-11-09: the video plays behind the
 * browser, the content we feature is inside it). `--hero-screen-tint` sets the frost (default 45%).
 */
const screenGlass =
  "bg-[color-mix(in_srgb,var(--color-surface)_var(--hero-screen-tint,45%),transparent)] backdrop-blur-[3px] [&>img]:size-full [&>img]:object-contain [&>video]:size-full [&>video]:object-contain";
const browserGlassClasses = `relative aspect-[16/10] overflow-hidden ${screenGlass}`;
const autoGlassClasses =
  `absolute inset-x-[3.59%] top-[1.66%] bottom-[1.66%] overflow-hidden rounded-[15.2%/6.74%] md:relative md:inset-auto md:aspect-[16/10] md:rounded-none ${screenGlass}`;
/** The browser's chrome: a 28px bar with three dots and a centred address pill in the code face. */
const chromeClasses = "relative flex h-7 items-center border-b border-border bg-surface px-3";
const autoChromeClasses = "relative hidden h-7 items-center border-b border-border bg-surface px-3 md:flex";
/** Over media the bar is frosted like the phone's bezel (82% surface), so the media reads faintly through it. */
const chromeGlassClasses =
  "relative flex h-7 items-center border-b border-border bg-[color-mix(in_srgb,var(--color-surface)_82%,transparent)] px-3 backdrop-blur-md";
const autoChromeGlassClasses =
  "relative hidden h-7 items-center border-b border-border bg-[color-mix(in_srgb,var(--color-surface)_82%,transparent)] px-3 backdrop-blur-md md:flex";

/** The browser's top bar. The dots are decoration; the address is shown, not a link. */
function BrowserChrome({ address, auto, glass }: { address?: string; auto: boolean; glass: boolean }) {
  const classes = glass ? (auto ? autoChromeGlassClasses : chromeGlassClasses) : auto ? autoChromeClasses : chromeClasses;
  return (
    <div className={classes} aria-hidden data-hero-chrome="">
      <span className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-error" />
        <span className="size-2.5 rounded-full bg-warning" />
        <span className="size-2.5 rounded-full bg-success" />
      </span>
      {address ? (
        <span className="absolute left-1/2 max-w-[60%] -translate-x-1/2 truncate rounded-full bg-[color-mix(in_srgb,var(--color-surface)_92%,var(--color-text-primary))] px-3 py-0.5 font-mono type-caption text-muted">
          {address}
        </span>
      ) : null}
    </div>
  );
}

/**
 * An iPhone outline: a thin (14 of 390) rounded bezel in the page's surface colour, a glass screen that lets the
 * media through with a faint sheen, the Dynamic Island, and the side buttons. Drawn at 390 × 844.
 */
function PhoneFrame({ id, empty, className = "pointer-events-none relative z-10 block h-auto w-full overflow-visible" }: { id: string; empty: boolean; className?: string }) {
  const sheen = `${id}-sheen`;
  return (
    // Above the screen content (z-10), so the bezel, glass and Dynamic Island sit over the caption's scrim.
    <svg viewBox="0 0 390 844" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="white" stopOpacity="0.04" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Side buttons */}
      <rect x="-3" y="180" width="4" height="34" rx="2" fill="var(--color-border-emphasized)" />
      <rect x="-3" y="236" width="4" height="62" rx="2" fill="var(--color-border-emphasized)" />
      <rect x="-3" y="312" width="4" height="62" rx="2" fill="var(--color-border-emphasized)" />
      <rect x="389" y="260" width="4" height="96" rx="2" fill="var(--color-border-emphasized)" />
      {/* Bezel: the body with the screen cut out */}
      <path
        fillRule="evenodd"
        fill="color-mix(in srgb, var(--color-surface) 82%, transparent)"
        stroke="var(--color-border-emphasized)"
        strokeWidth="1.5"
        d="M64 1h262a63 63 0 0 1 63 63v716a63 63 0 0 1-63 63H64A63 63 0 0 1 1 780V64A63 63 0 0 1 64 1Z
           M69 14h252a55 55 0 0 1 55 55v706a55 55 0 0 1-55 55H69a55 55 0 0 1-55-55V69a55 55 0 0 1 55-55Z"
      />
      {/* With no media behind it, the glass is filled so it still reads as a screen */}
      {empty ? (
        <rect x="14" y="14" width="362" height="816" rx="55" fill="color-mix(in srgb, var(--color-surface) 92%, var(--color-text-primary))" />
      ) : null}
      {/* Glass: a faint sheen over the media */}
      <rect x="14" y="14" width="362" height="816" rx="55" fill={`url(#${sheen})`} />
      <rect x="14" y="14" width="362" height="816" rx="55" fill="none" stroke="black" strokeOpacity="0.18" />
      {/* Dynamic Island (screen recordings leave a gap for it in the status bar) */}
      <rect x="143" y="30" width="104" height="31" rx="15.5" fill="#0b0b0c" />
    </svg>
  );
}

/**
 * A muted, looping background video with no controls (Randy, 2026-10-27: "no play button or pause
 * button"). It doesn't start on its own when the visitor prefers reduced motion; the poster stays.
 */
function HeroVideo({ src, poster, className = mediaClasses, slot = "video" }: { src: string; poster?: string; className?: string; slot?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.play().catch(() => {});
  }, [src]);

  return (
    <div className={className} data-hero-media={slot === "video" ? "" : undefined} data-slot={slot} data-slot-optional="">
      <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-hidden />
    </div>
  );
}

/**
 * The top-edge blur: four fixed layers, each blurring a little more than the last and masked to a lower
 * band, so the blur ramps up toward the very top; a light fade to the page colour finishes it. 48px
 * deep, the hero's own top space, so nothing is blurred until it scrolls.
 */
function EdgeBlur() {
  const layer = "absolute inset-0";
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-12" aria-hidden data-hero-edge-blur="">
      <div className={cn(layer, "backdrop-blur-[1px] [mask-image:linear-gradient(to_top,transparent,black_40%)]")} />
      <div className={cn(layer, "backdrop-blur-[2px] [mask-image:linear-gradient(to_top,transparent_25%,black_60%)]")} />
      <div className={cn(layer, "backdrop-blur-[4px] [mask-image:linear-gradient(to_top,transparent_50%,black_80%)]")} />
      <div className={cn(layer, "backdrop-blur-[8px] [mask-image:linear-gradient(to_top,transparent_70%,black)]")} />
      <div className={cn(layer, "bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--color-surface)_70%,transparent),transparent)]")} />
    </div>
  );
}

export function HeroPhoneCenter({
  nav,
  eyebrow,
  eyebrowHref,
  eyebrowIcon,
  headline,
  subhead,
  actions,
  logos,
  device = "phone",
  address,
  media,
  backdrop,
  video,
  screen,
  app,
  appVideo,
  edgeBlur = false,
  className,
}: HeroPhoneCenterProps) {
  const headingId = useId();
  const frameId = useId().replace(/:/g, "");
  const backdropped = backdrop != null || video != null || media != null;
  const ownScreenClasses =
    device === "auto"
      ? backdropped
        ? autoGlassClasses
        : autoScreenClasses
      : backdropped
        ? browserGlassClasses
        : browserScreenClasses;
  const stageDeviceClasses = !backdropped || device === "phone" ? stageClasses : device === "auto" ? autoStageClasses : browserStageClasses;
  const backdropClasses = deviceMediaClasses[device];

  return (
    <div className={cn(rootClasses, className)} data-pattern="hero-phone-center">
      {edgeBlur ? <EdgeBlur /> : null}
      {nav != null ? <div data-slot="nav" data-slot-optional="">{nav}</div> : null}
      <section aria-labelledby={headingId} className={sectionClasses}>
        <div className={copyClasses}>
          {eyebrow != null ? (
            // Keep it to about 30 characters; a longer line is cut with an ellipsis rather than spill.
            // Tight to the headline (12px) and outlined, never filled (Eyebrow rules E5, E10).
            <div className="mb-3 flex max-w-full justify-start md:justify-center" data-slot="eyebrow" data-slot-optional="">
              {eyebrowHref ? (
                <Badge variant="neutral" emphasis="outline" size="md" icon={eyebrowIcon} render={<a href={eyebrowHref} />}>
                  <span className="inline-flex max-w-[min(30ch,80vw)] items-center gap-1.5">
                    <span className="truncate">{eyebrow}</span>
                    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden focusable="false">
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                  </span>
                </Badge>
              ) : (
                <p className="type-eyebrow text-muted">{eyebrow}</p>
              )}
            </div>
          ) : null}
          <h1 id={headingId} className={headlineClasses}>
            {headline}
          </h1>
          {subhead != null ? <p className={subheadClasses}>{subhead}</p> : null}
          {actions != null ? (
            <div className={actionsClasses} data-slot="actions" data-slot-optional="">
              {actions}
            </div>
          ) : null}
        </div>

        {logos != null ? (
          <div className={logosClasses} data-slot="logos" data-slot-optional="">
            {logos}
          </div>
        ) : null}

        <div className={stageDeviceClasses} data-hero-stage="">
          {backdrop != null ? (
            <div className={backdropClasses} aria-hidden data-hero-media="" data-slot="backdrop" data-slot-optional="">
              {backdrop}
            </div>
          ) : video != null ? (
            <HeroVideo src={video.src} poster={video.poster} className={backdropClasses} />
          ) : media != null ? (
            <div className={backdropClasses} data-hero-media="" data-slot="media">
              {media}
            </div>
          ) : null}
          <div className={(backdropped ? deviceOverMediaClasses : deviceClasses)[device]} data-hero-device={device}>
            {device !== "phone" ? <BrowserChrome address={address} auto={device === "auto"} glass={backdropped} /> : null}
            {device === "phone" ? (
              appVideo != null ? (
                <HeroVideo src={appVideo.src} poster={appVideo.poster} className={appClasses} slot="app" />
              ) : app != null ? (
                <div className={appClasses} data-hero-app="" data-slot="app" data-slot-optional="">
                  {app}
                </div>
              ) : null
            ) : appVideo != null ? (
              <HeroVideo src={appVideo.src} poster={appVideo.poster} className={ownScreenClasses} slot="app" />
            ) : (
              <div className={ownScreenClasses} data-hero-app="" data-slot="app" data-slot-optional="">
                {app}
              </div>
            )}
            {device === "phone" ? (
              <PhoneFrame id={frameId} empty={backdrop == null && video == null && media == null && app == null && appVideo == null} />
            ) : device === "auto" ? (
              <PhoneFrame id={frameId} empty={false} className="pointer-events-none relative z-10 block h-auto w-full overflow-visible md:hidden" />
            ) : null}
            {screen != null ? (
              <div className={screenClasses} data-hero-screen="" data-slot="screen" data-slot-optional="">
                <div className={screenTextClasses}>{screen}</div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
