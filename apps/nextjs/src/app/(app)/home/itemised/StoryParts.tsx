import type { PersonLookup } from "@flatsby/validators/expenses/formatting";
import type { ItemisedQuestion } from "@flatsby/validators/itemised";

import { cn } from "@flatsby/ui";

import { EASE } from "./motion";

export interface Story {
  groupId: number;
  groupName: string;
  subtitle: string;
  me: number;
  person: PersonLookup;
  format: (question: ItemisedQuestion, value: number) => string;
}

const LONG_NUMBER = 8;

export function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium text-zinc-400">{children}</p>;
}

export function Huge({
  fit,
  className,
  style,
  children,
}: {
  fit?: string;
  className?: string;
  style?: React.CSSProperties;
  children: string;
}) {
  return (
    <p
      className={cn(
        "font-extrabold tracking-tighter tabular-nums",
        (fit ?? children).length > LONG_NUMBER ? "text-5xl" : "text-6xl",
        className,
      )}
      style={style}
    >
      {children}
    </p>
  );
}

export function Title({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h2
      className={cn(
        "text-4xl leading-none font-extrabold tracking-tighter wrap-break-word",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function Spacer() {
  return <div className="min-h-4 flex-1" />;
}

export function LegendRow({
  dot,
  label,
  value,
}: {
  dot?: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="flex min-w-0 items-center gap-2.5">
        {dot && <span className={cn("size-2 shrink-0 rounded-full", dot)} />}
        <span className="truncate">{label}</span>
      </span>
      <span className="shrink-0 text-zinc-400 tabular-nums">{value}</span>
    </div>
  );
}

export function StoryButton({
  variant = "light",
  className,
  style,
  ...props
}: React.ComponentProps<"button"> & { variant?: "light" | "dark" }) {
  return (
    <button
      type="button"
      style={{ transitionTimingFunction: EASE, ...style }}
      className={cn(
        "pointer-events-auto flex h-12 items-center justify-center gap-2 rounded-2xl font-semibold transition-opacity active:opacity-80 disabled:opacity-50",
        variant === "light"
          ? "bg-zinc-50 text-zinc-950"
          : "bg-zinc-800 text-zinc-50",
        className,
      )}
      {...props}
    />
  );
}
