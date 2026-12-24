/**
 * Example content for Stats — Wheel: six results of different kinds (a count, a sum, a percentage, a time, a
 * ratio, a count of people) from Hearthline, a made-up home-insulation co-op. A client page uses its own
 * figures, with a source for each.
 */
import { Button } from "@thewhatmatters/wmds";
import { StatsWheel, type StatsWheelFigure, type StatsWheelProps } from "./StatsWheel";

export const meta = {
  type: "Stats",
  name: "Stats — Wheel",
  purpose: "Results of different kinds on a wheel the visitor turns: the middle row lit, the rest leaning away, beside a short statement.",
};

const figures: StatsWheelFigure[] = [
  {
    id: "homes",
    value: "4,800",
    label: "Homes insulated since 2019",
    detail: "Lofts, walls and floors, most of them terraced houses built before 1930.",
  },
  {
    id: "saved",
    value: "$2.1m",
    label: "Saved on members’ energy bills last year",
    detail: "Worked out from each home’s meter readings, the year before the work and the year after.",
  },
  {
    id: "heat",
    value: "38%",
    label: "Less heat lost after a retrofit",
    detail: "The average from heat surveys on 220 homes, before and after.",
  },
  {
    id: "days",
    value: "9 days",
    label: "From first visit to finished work",
    detail: "Most of it is drying time: a crew is in the house for three.",
  },
  {
    id: "neighbours",
    value: "1 in 4",
    label: "New members sent by a neighbour",
    detail: "We ask everyone who joins how they heard about us.",
  },
  {
    id: "fitters",
    value: "140",
    label: "Local fitters trained",
    detail: "Paid while they learn, and most of them still work with us.",
  },
];

export default function Example(props: Partial<StatsWheelProps>) {
  return (
    <StatsWheel
      eyebrow="Results"
      heading="Six years of warmer homes, and what they add up to."
      lead="Every figure comes from our own records and our members’ bills."
      action={
        <Button role="outline" size="lg" render={<a href="#report" />}>
          Read the yearly report
        </Button>
      }
      figures={figures}
      {...props}
    />
  );
}
