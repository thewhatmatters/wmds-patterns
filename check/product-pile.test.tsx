/** Footer — Product Pile: where a card goes beside its object, and what Escape leaves for the keyboard. */
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cardSpots, placeCardBeside, ringAround, type Box } from "../patterns/footer/product-pile/FooterProductPile";
import Example from "../patterns/footer/product-pile/example";

const card = { width: 208, height: 140 };
const section = { width: 750, height: 1300 };
const object: Box = { left: 455, top: 976, right: 751, bottom: 1157 };
const whole = { top: 0, bottom: section.height };
const put = (box: Box, seen: { top: number; bottom: number }, words: Box[] = []) => {
  const place = placeCardBeside(box, card, section, seen, words);
  const [x, y] = cardSpots(box, card, section.width, place)[place.side];
  return { x, y, bottom: y + card.height };
};

describe("Footer — Product Pile: a card's place", () => {
  it("is above its object when there's room, whatever is on screen around it", () => {
    const usual = put(object, whole);
    expect(usual.bottom).toBe(object.top - 12);
    expect(put(object, { top: usual.y, bottom: section.height })).toEqual(usual);
    expect(put(object, { top: usual.y - 300, bottom: usual.bottom })).toEqual(usual);
  });

  it("stays on screen when the window is low", () => {
    for (let top = 700; top <= 980; top += 10) {
      for (const height of [180, 320, 390]) {
        const { y, bottom } = put(object, { top, bottom: top + height });
        expect(y, `${top} ${height}`).toBeGreaterThanOrEqual(top);
        expect(bottom, `${top} ${height}`).toBeLessThanOrEqual(Math.min(top + height, section.height));
      }
    }
  });

  it("goes beside its object, not over it, when there's no room above", () => {
    const { x } = put(object, { top: 980, bottom: 1300 });
    expect(x + card.width).toBeLessThanOrEqual(object.left - 12);
  });

  it("keeps clear of the words when another side is free", () => {
    const usual = put(object, whole);
    const words = [{ left: 0, top: 0, right: section.width, bottom: usual.bottom }];
    expect(put(object, whole, words).y).toBeGreaterThanOrEqual(usual.bottom - 1);
  });

  it("gives up its padding, then its top, before its link when the screen is lower than the card", () => {
    expect(put(object, { top: 1000, bottom: 1120 })).toMatchObject({ y: 990, bottom: 1130 });
    expect(put(object, { top: 1000, bottom: 1060 }).bottom).toBe(1076);
  });
});

describe("Footer — Product Pile: the ring after Escape", () => {
  it("goes around its object, and stops short of the section's edges", () => {
    const middle = { left: 200, top: 900, right: 400, bottom: 1100 };
    expect(ringAround(middle, section)).toEqual(middle);
    expect(ringAround({ left: -22, top: -3, right: 772, bottom: 1310 }, section)).toEqual({ left: 4, top: 4, right: 746, bottom: 1296 });
  });
});

it("Footer — Product Pile: every card has a ring for its object, for when Escape has put the card away", () => {
  const html = renderToString(<Example />);
  const cards = html.match(/type-heading-4"/g) ?? [];
  expect(cards.length).toBeGreaterThan(0);
  expect(html.match(/group-has-\[a:focus-visible\]\/card:visible[^>]*data-slot="ring"/g)).toHaveLength(cards.length);
});
