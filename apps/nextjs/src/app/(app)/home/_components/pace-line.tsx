import type { Pace } from "@flatsby/validators/home";

import { paceChart } from "@flatsby/validators/home";

const SIZE = { width: 72, height: 22 };
const DOT = 4;

export function PaceLine({ pace, today }: { pace: Pace; today: string }) {
  const { now, before, end } = paceChart(pace, today, SIZE);

  return (
    <svg
      viewBox={`${-DOT} ${-DOT} ${SIZE.width + 2 * DOT} ${SIZE.height + 2 * DOT}`}
      width={SIZE.width + 2 * DOT}
      height={SIZE.height + 2 * DOT}
      fill="none"
      strokeLinecap="round"
      aria-hidden
      className="inline align-text-bottom"
    >
      <path
        d={before}
        strokeWidth={2}
        strokeDasharray="0.5 4.5"
        className="stroke-muted-foreground/60"
      />
      <path
        d={now}
        strokeWidth={2.5}
        strokeLinejoin="round"
        className="stroke-foreground"
      />
      <circle cx={end.x} cy={end.y} r={DOT} className="fill-foreground" />
    </svg>
  );
}
