"use client";

import type { Itemised } from "@flatsby/validators/itemised";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import {
  CARD_DOTS,
  cardDots,
  itemisedOnHome,
  MOTION,
  shoppingFill,
} from "@flatsby/validators/itemised";

import { useToday } from "~/app/_components/local-clock";
import {
  EASE,
  motion,
  pulse,
  storyMotion,
  useReducedMotion,
} from "../itemised/motion";
import { useItemised } from "../itemised/useItemised";
import { useHomeCardOpened } from "./home-card";

const GLOW_EVERY_MS = 3000;
const GLOW_MS = 600;
const GLOW_SCALE = 1.35;

export function ItemisedCard({ groupId }: { groupId: number }) {
  const t = useTranslations();
  const opened = useHomeCardOpened(groupId);
  const today = useToday();
  const { itemised } = useItemised(groupId);

  if (!itemised || !today || !itemisedOnHome(itemised, today)) return null;

  return (
    <Link
      href="/home/itemised"
      data-testid="home-card-itemised"
      onClick={() => opened("itemised")}
      className="itemised-motion flex items-center gap-4 rounded-3xl border border-zinc-950 bg-zinc-950 p-4 text-zinc-50 transition hover:-translate-y-0.5 hover:border-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
      style={{ ...storyMotion, transitionTimingFunction: EASE }}
    >
      <div className="flex min-w-0 flex-1 flex-col" style={motion("rise", 0)}>
        <p className="text-2xl leading-tight font-extrabold tracking-tight">
          {t("itemised.card", { year: itemised.year })}
        </p>
        <p className="mt-0.5 text-sm leading-snug text-zinc-400">
          {t("itemised.cardBody")}
        </p>
        <span className="mt-3 grid size-8 place-items-center rounded-full bg-zinc-50 text-zinc-950">
          <Play className="size-3.5 translate-x-px fill-current" />
        </span>
      </div>
      <CardDots items={itemised.items} />
    </Link>
  );
}

function useGlow(count: number) {
  const reduced = useReducedMotion();
  const [glow, setGlow] = useState<{ dot: number; turn: number } | null>(null);

  useEffect(() => {
    if (reduced || count === 0) return;
    const timer = setInterval(
      () =>
        setGlow((last) => ({
          dot: Math.floor(Math.random() * count),
          turn: (last?.turn ?? 0) + 1,
        })),
      GLOW_EVERY_MS,
    );
    return () => clearInterval(timer);
  }, [count, reduced]);

  return glow;
}

function CardDots({ items }: { items: Itemised["items"] }) {
  const dots = cardDots(items).map((category, index) => ({
    id: `${category}-${index}`,
    category,
    index,
    row: Math.floor(index / CARD_DOTS.columns),
  }));
  const glow = useGlow(dots.length);

  return (
    <div
      aria-hidden="true"
      className="grid shrink-0 gap-1.5"
      style={{
        gridTemplateColumns: `repeat(${CARD_DOTS.columns}, minmax(0, 1fr))`,
      }}
    >
      {dots.map(({ id, category, index, row }) => (
        <span
          key={id}
          className="block"
          style={motion("pop", (row * MOTION.stagger) / 2)}
        >
          <span
            key={glow?.dot === index ? glow.turn : 0}
            className={cn("block size-2 rounded-full", shoppingFill(category))}
            style={
              glow?.dot === index ? pulse(GLOW_SCALE, 0, GLOW_MS) : undefined
            }
          />
        </span>
      ))}
    </div>
  );
}
