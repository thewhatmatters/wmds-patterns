/**
 * FAQ — Grouped Index: the questions people ask before they write, sorted into a few lettered groups and set as a
 * ruled index on the page grid (after SAFDS's FAQ page). Each group is one ruled band: its letter and name on the
 * left, staying in view while its answers are read, and its numbered questions on the right as a WMDS `Accordion`.
 * An optional closing band sends anyone still unsure to a person.
 *
 * Motion: WMDS Accordion's own open and close, nothing else. Every question has an address (`#faq-…`), so a link
 * from an email or another page opens its answer.
 */
import { useEffect, useId, useState, type ReactNode } from "react";
import { Accordion, Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface FaqGroupedIndexQuestion {
  /** The question, in the asker's words and short: "How long does a project take?". */
  question: string;
  /** Slot: the answer, a sentence or three. Plain text, or paragraphs with a WMDS `<TextLink>`. */
  answer: ReactNode;
  /** Optional: the question's address after the prefix. Default: made from the question's words. */
  id?: string;
  /** Open when the page loads. Default false. */
  defaultOpen?: boolean;
}

export interface FaqGroupedIndexGroup {
  /** The group's name, two or three words: "Working together". */
  name: string;
  /** The group's questions, 3–7. */
  questions: FaqGroupedIndexQuestion[];
}

export interface FaqGroupedIndexProps {
  /** Optional: a short label beside the heading, e.g. "FAQ". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line or two. */
  heading: ReactNode;
  /** Optional: a sentence under the heading. */
  intro?: ReactNode;
  /** The groups, 2–5, in the order people meet the questions. */
  groups: FaqGroupedIndexGroup[];
  /** Optional: the closing band's title, e.g. "Still have a question?". Shown with `contact` or `actions`. */
  contactHeading?: ReactNode;
  /** Optional: a sentence in the closing band: who answers, and how soon. */
  contact?: ReactNode;
  /** Slot, optional: the closing band's action, one WMDS `<Button>` or `<TextLink>`. */
  actions?: ReactNode;
  /** The start of every question's address: "faq" gives `#faq-how-long-does-a-project-take`. Default "faq". */
  anchorPrefix?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** The label column: 3 of 8 columns on tablet, 4 of 12 on desktop. The questions take the rest. */
const labelSpanClasses = "col-span-full md:col-span-3 lg:col-span-4";
const listSpanClasses = "col-span-full md:col-span-5 lg:col-span-8";
/** The heading starts on the questions' first column, so the header lines up with the index below (Grid rule). */
const headingClasses = "text-balance type-heading-1 text-fg";
const introClasses = "mt-4 max-w-[36em] text-pretty text-fg type-lead md:mt-6";
/** One ruled band per group, on the page's own columns (subgrid). The first sits 40 / 64 under the header. */
const groupClasses =
  "col-span-full grid grid-cols-subgrid border-t border-border pb-10 first-of-type:mt-10 md:first-of-type:mt-16";
/**
 * The group's letter and name share the first question's 44px row. From md they stay in view while a long group
 * scrolls past (sticky inside the group's band). On desktop the letter takes the first column on its own.
 */
const labelClasses =
  "col-span-full flex h-11 items-center md:sticky md:top-4 md:col-span-3 md:self-start lg:col-span-4 lg:grid lg:grid-cols-subgrid";
const letterClasses = "mr-3 font-mono text-xs tabular-nums text-muted lg:mr-0";
const nameClasses = "type-heading-3 text-fg lg:col-span-3";
const numberClasses = "font-mono text-xs tabular-nums text-muted";
/**
 * The question in the answer's own size (17px), a step heavier, so it never reads smaller than its answer.
 * scroll-mt: a link to a question lands with its row clear of the top edge (and of a fixed page nav).
 */
const questionClasses = "scroll-mt-24 font-medium text-fg type-large";
/** The answer starts on the question's own edge (past the 24px number slot and its 10px gap). */
const answerClasses = "flex max-w-[40em] flex-col gap-3 text-pretty pl-[2.125rem]";
const contactClasses = "col-span-full grid grid-cols-subgrid border-t border-border pt-6 md:pt-8";
const contactBodyClasses = "mt-2 flex flex-col items-start gap-6 md:mt-0";

/** "faq" + "How long does a project take?" → "faq-how-long-does-a-project-take". */
function anchorFor(prefix: string, question: FaqGroupedIndexQuestion, fallback: string) {
  const slug = (question.id ?? question.question)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${prefix}-${slug === "" ? fallback : slug}`;
}

export function FaqGroupedIndex({
  eyebrow,
  heading,
  intro,
  groups,
  contactHeading,
  contact,
  actions,
  anchorPrefix = "faq",
  tone = "default",
  className,
}: FaqGroupedIndexProps) {
  const headingId = useId();
  const groupId = useId();
  const anchors = groups.map((group, groupIndex) =>
    group.questions.map((question, index) => anchorFor(anchorPrefix, question, `${groupIndex + 1}-${index + 1}`)),
  );
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(groups.flatMap((group, groupIndex) => group.questions.flatMap((question, index) => (question.defaultOpen ? [anchors[groupIndex][index]] : [])))),
  );
  const known = anchors.flat().join(" ");

  // A link to a question (`/faq#faq-who-will-i-work-with`) opens its answer; the browser scrolls to it.
  useEffect(() => {
    const openFromAddress = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id === "" || !known.split(" ").includes(id)) return;
      setOpen((current) => (current.has(id) ? current : new Set(current).add(id)));
    };
    openFromAddress();
    window.addEventListener("hashchange", openFromAddress);
    return () => window.removeEventListener("hashchange", openFromAddress);
  }, [known]);

  const toggle = (id: string, next: boolean) =>
    setOpen((current) => {
      const copy = new Set(current);
      if (next) copy.add(id);
      else copy.delete(id);
      return copy;
    });

  return (
    <div className={cn("relative w-full", className)} data-pattern="faq-grouped-index">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={cn(labelSpanClasses, eyebrow == null && "hidden md:block")}>
          {eyebrow != null ? (
            // Beside the heading from md; tight over it on phones (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted md:mb-0 md:pt-3" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
        </div>
        <div className={listSpanClasses}>
          <h2 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h2>
          {intro != null ? (
            <p className={introClasses} data-slot="intro" data-slot-optional="">
              {intro}
            </p>
          ) : null}
        </div>

        {groups.map((group, groupIndex) => (
          <section key={group.name} className={groupClasses} aria-labelledby={`${groupId}-${groupIndex}`} data-slot="group">
            <div className={labelClasses}>
              <span className={letterClasses} aria-hidden>
                ({String.fromCharCode(65 + (groupIndex % 26))})
              </span>
              <h3 id={`${groupId}-${groupIndex}`} className={nameClasses}>
                {group.name}
              </h3>
            </div>
            <div className={listSpanClasses}>
              {/* Each question is an h4 under its group's h3 (WMDS 0.4.55 `headingLevel`; nothing changes to the eye). */}
              <Accordion variant="plain" flush size="reading" headingLevel={4}>
                {group.questions.map((question, index) => {
                  const id = anchors[groupIndex][index];
                  return (
                    <Accordion.Item
                      key={id}
                      open={open.has(id)}
                      onOpenChange={(next) => toggle(id, next)}
                      leading={<span className={numberClasses}>{String(index + 1).padStart(2, "0")}</span>}
                      label={
                        <span id={id} className={questionClasses}>
                          {question.question}
                        </span>
                      }
                    >
                      <div className={answerClasses}>{question.answer}</div>
                    </Accordion.Item>
                  );
                })}
              </Accordion>
            </div>
          </section>
        ))}

        {contact != null || actions != null ? (
          <div className={contactClasses} data-slot="contact" data-slot-optional="">
            <div className={cn(labelSpanClasses, contactHeading == null && "hidden md:block")}>
              {contactHeading != null ? <h3 className="text-balance type-heading-3 text-fg">{contactHeading}</h3> : null}
            </div>
            <div className={cn(listSpanClasses, contactBodyClasses)}>
              {contact != null ? <p className="max-w-[36em] text-pretty text-fg type-large">{contact}</p> : null}
              {actions != null ? (
                <div data-slot="actions" data-slot-optional="">
                  {actions}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </Band>
    </div>
  );
}
