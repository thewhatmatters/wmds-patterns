/**
 * Example content for Header — Mega Menu: a made-up web studio's header over a placeholder page tall enough to
 * scroll, so the compact bar shows. "Services" opens two columns of links; "Resources" opens a column of links and a
 * featured card. Replace the pages, brand and action with the site's own.
 */
import { Button, SiteNav } from "@thewhatmatters/wmds";
import { HeaderMegaMenu, type HeaderMegaMenuProps } from "./HeaderMegaMenu";

export const meta = {
  type: "Header",
  name: "Header — Mega Menu",
  purpose: "The site header where one or two items open a mega menu of link columns and a featured card, with a full-height menu on phones and a compact bar on scroll.",
};

/** A flat stand-in for the post's picture, in WMDS chart colours (use a real image with `alt`). */
function FeaturedPicture() {
  return (
    <div className="aspect-[16/9] w-full overflow-hidden rounded-md [&_svg]:size-full">
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A checklist beside a small web page">
        <rect width="320" height="180" fill="color-mix(in srgb, var(--color-chart-categorical-1), black 45%)" />
        <rect x="40" y="36" width="110" height="108" rx="8" fill="color-mix(in srgb, var(--color-chart-categorical-1), white 55%)" />
        <rect x="170" y="36" width="110" height="20" rx="6" fill="var(--color-chart-categorical-5)" />
        <rect x="170" y="68" width="110" height="20" rx="6" fill="var(--color-chart-categorical-3)" />
        <rect x="170" y="100" width="110" height="20" rx="6" fill="var(--color-chart-categorical-4)" />
      </svg>
    </div>
  );
}

export function HeaderMegaMenuExample(props: Partial<HeaderMegaMenuProps>) {
  return (
    <>
      <HeaderMegaMenu
        brand={<SiteNav.Brand href="#home">WhatMatters</SiteNav.Brand>}
        items={[
          {
            label: "Services",
            sections: [
              {
                label: "Websites",
                pages: [
                  { label: "Web design", href: "#web-design" },
                  { label: "Rebuilds", href: "#rebuilds" },
                  { label: "Care plans", href: "#care" },
                ],
              },
              {
                label: "Brand",
                pages: [
                  { label: "Logos and identity", href: "#identity" },
                  { label: "Photography", href: "#photography" },
                ],
              },
            ],
          },
          { label: "Work", href: "#work" },
          { label: "Pricing", href: "#pricing" },
          {
            label: "Resources",
            sections: [
              {
                label: "Read",
                span: 2,
                grid: true,
                pages: [
                  { label: "Journal", href: "#journal" },
                  { label: "Guides", href: "#guides" },
                  { label: "Case studies", href: "#case-studies" },
                  { label: "Newsletter", href: "#newsletter" },
                ],
              },
            ],
            featured: {
              label: "Latest",
              media: <FeaturedPicture />,
              title: "A design system that checks itself",
              description: "How a page can tell you when it drifts from the rules.",
              href: "#journal-latest",
              linkLabel: "Read the post",
            },
          },
        ]}
        secondary={
          <Button role="ghost" size="sm" render={<a href="#signin" />}>
            Sign in
          </Button>
        }
        action={
          <Button role="primary" size="sm" render={<a href="#sketch" />} className="whitespace-nowrap">
            Get my free sketch
          </Button>
        }
        menuAction={
          <Button role="primary" size="lg" render={<a href="#sketch" />}>
            Get my free sketch
          </Button>
        }
        {...props}
      />
      {/* Placeholder page: tall enough to scroll, so the compact bar shows. */}
      <main className="grid-page">
        <div className="col-span-full h-[160vh] rounded-[var(--radius-surface)] border border-dashed border-border" aria-hidden />
      </main>
    </>
  );
}

export default HeaderMegaMenuExample;
