/**
 * Header — Mega Menu: the site header with one or two top-level items that open a mega menu, for a site with more
 * pages than a bar can hold (after Abatable's header, where "Solutions" opens columns of links under the bar and
 * "Resources" adds a featured card). WMDS `SiteNav` does the work: `SiteNav.Menu` is the trigger and its panel,
 * `SiteNav.MenuSection` the columns, `SiteNav.MenuLink` the rows and `SiteNav.Featured` the optional card.
 *
 * Header and mobile menu rule N4: two levels at most (a link or a menu, never a menu inside a menu), the menu
 * opens on click, tap or Enter, and on hover with a short open delay and a 0.5s close delay so a diagonal move to
 * the panel doesn't lose it. On phones the menu's links sit in the full-height menu under their group's caption
 * (sub-pages with a back row, N8, is WMDS gap #45).
 */
import type { ReactElement, ReactNode } from "react";
import { SiteNav } from "@thewhatmatters/wmds";

export interface HeaderMegaMenuPage {
  label: string;
  href: string;
  /** Optional Lucide glyph before the label. */
  icon?: ReactElement;
}

export interface HeaderMegaMenuSection {
  /** The column's overline: "Websites", "By industry". */
  label: string;
  /** 1–3 grid tracks wide. Default 1. */
  span?: 1 | 2 | 3;
  /** The column's links, up to about six. */
  pages: HeaderMegaMenuPage[];
  /** Lay the links in two columns (WMDS `SiteNav.MenuLinkGrid`): for a column of `span` 2 or more. */
  grid?: boolean;
}

export interface HeaderMegaMenuFeatured {
  /** The column's overline: "Latest". */
  label: string;
  /** Slot: a picture (WMDS `SiteNav.MenuMedia`, or an `<img>` with `alt`). */
  media: ReactNode;
  title: string;
  description?: string;
  href: string;
  /** The link under the text. Default "Read more". */
  linkLabel?: string;
}

/** One item of the bar: a plain link, or a menu that opens a panel of columns (give `sections`). */
export type HeaderMegaMenuItem =
  | { label: string; href: string; current?: boolean; sections?: undefined; featured?: undefined }
  | { label: string; href?: undefined; current?: undefined; sections: HeaderMegaMenuSection[]; featured?: HeaderMegaMenuFeatured };

export interface HeaderMegaMenuProps {
  /** Slot: the brand, a WMDS `<SiteNav.Brand href="/">Name</SiteNav.Brand>`. */
  brand: ReactNode;
  /** The bar's items, key word first: 3–6 in all, and one or two of them menus. */
  items: HeaderMegaMenuItem[];
  /** Slot: the bar's main button, a WMDS `<Button size="sm">`. */
  action: ReactNode;
  /** Slot: the same action as a full-width WMDS `<Button>` at the bottom of the phone menu. */
  menuAction: ReactNode;
  /** Slot, optional: a quieter link beside the main button on desktop (Sign in). */
  secondary?: ReactNode;
  /** `fixed` (default) is page chrome: in flow at the top, then the floating compact bar on scroll. */
  placement?: "fixed" | "inline";
  className?: string;
}

/** A caption over a menu's links in the phone menu, aligned with the rows' text. */
const mobileCaptionClasses = "px-4 pt-6 pb-1 type-eyebrow text-muted";

function links(section: HeaderMegaMenuSection) {
  return section.pages.map((page) => (
    <SiteNav.MenuLink key={page.href} href={page.href} icon={page.icon}>
      {page.label}
    </SiteNav.MenuLink>
  ));
}

export function HeaderMegaMenu({ brand, items, action, menuAction, secondary, placement = "fixed", className }: HeaderMegaMenuProps) {
  return (
    <div data-pattern="header-mega-menu" className={className}>
      <SiteNav
        placement={placement}
        start={<div data-slot="brand">{brand}</div>}
        middle={
          // Opens on hover after 0.1s and closes 0.5s after the pointer leaves (rule N4); click and Enter always open it.
          <SiteNav.Links delay={100} closeDelay={500}>
            {items.map((item) =>
              item.sections ? (
                <SiteNav.Menu key={item.label} label={item.label}>
                  {item.sections.map((section) => (
                    <SiteNav.MenuSection key={section.label} label={section.label} span={section.span}>
                      {section.grid ? <SiteNav.MenuLinkGrid>{links(section)}</SiteNav.MenuLinkGrid> : links(section)}
                    </SiteNav.MenuSection>
                  ))}
                  {item.featured ? (
                    <SiteNav.MenuSection label={item.featured.label}>
                      <SiteNav.Featured
                        media={item.featured.media}
                        title={item.featured.title}
                        description={item.featured.description}
                        href={item.featured.href}
                        linkLabel={item.featured.linkLabel}
                      />
                    </SiteNav.MenuSection>
                  ) : null}
                </SiteNav.Menu>
              ) : (
                <SiteNav.Link key={item.href} href={item.href} current={item.current}>
                  {item.label}
                </SiteNav.Link>
              ),
            )}
          </SiteNav.Links>
        }
        end={
          <div className="flex items-center gap-2" data-slot="action">
            {secondary != null ? <span className="max-md:hidden" data-slot="secondary" data-slot-optional="">{secondary}</span> : null}
            {action}
          </div>
        }
        mobile={items.flatMap((item) =>
          item.sections
            ? [
                <p key={item.label} className={mobileCaptionClasses}>
                  {item.label}
                </p>,
                ...item.sections.flatMap((section) =>
                  section.pages.map((page) => (
                    <SiteNav.MobileLink key={page.href} href={page.href}>
                      {page.label}
                    </SiteNav.MobileLink>
                  )),
                ),
              ]
            : [
                <SiteNav.MobileLink key={item.href} href={item.href} current={item.current}>
                  {item.label}
                </SiteNav.MobileLink>,
              ],
        )}
        mobileAction={<div data-slot="menuAction">{menuAction}</div>}
      />
    </div>
  );
}
