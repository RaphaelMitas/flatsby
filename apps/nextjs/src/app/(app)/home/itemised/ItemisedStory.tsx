"use client";

import type { Translate } from "@flatsby/i18n/message-key";
import type { PersonMember } from "@flatsby/validators/expenses/formatting";
import type {
  Itemised,
  ItemisedQuestion,
  ItemisedSlide,
} from "@flatsby/validators/itemised";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import FlatsbyCat from "@flatsby/ui/custom/icons/FlatsbyCat";
import { personLookup } from "@flatsby/validators/expenses/formatting";
import {
  formatGuess,
  guessPosition,
  guessQuestionOf,
  receiptSubtitle,
  SLIDE_TAP_GUARD_MS,
  yourGuess,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { useTRPC } from "~/trpc/react";
import { GuessSlide } from "./Guess";
import { EASE, storyMotion } from "./motion";
import { ReceiptSlide } from "./ReceiptSlide";
import {
  AnthemSlide,
  BookendsSlide,
  ChoresSlide,
  CoverSlide,
  ItemsSlide,
  MoneySlide,
  TypeSlide,
  WaitSlide,
} from "./Slides";
import { useItemised, useReportItemisedUse } from "./useItemised";

const storyTheme = {
  colorScheme: "dark",
  "--foreground": "var(--color-zinc-50)",
  "--primary": "var(--color-zinc-50)",
  "--muted": "var(--color-zinc-800)",
  "--ring": "var(--color-zinc-400)",
  "--cat-detail": "var(--color-zinc-950)",
  ...storyMotion,
} satisfies CSSProperties & Record<`--${string}`, string | number>;

function storyOf(
  group: {
    id: number;
    name: string;
    groupMembers: (PersonMember & { id: number; isActive: boolean })[];
    thisGroupMember: { id: number };
  },
  currency: string,
  t: Translate,
  locale: string,
): Story {
  const me = group.thisGroupMember.id;
  return {
    groupId: group.id,
    groupName: group.name,
    subtitle: receiptSubtitle(group, t),
    me,
    person: personLookup(group.groupMembers, me, t),
    format: (question, value) => formatGuess(question, value, currency, locale),
  };
}

export function ItemisedStory({ groupId }: { groupId: number }) {
  const t = useTranslations();
  const locale = useLocale();
  const trpc = useTRPC();
  const { isPending, itemised, slides } = useItemised(groupId);
  const { data: group, isPending: groupPending } = useQuery(
    trpc.group.getGroup.queryOptions({ id: groupId }),
  );

  if ((!isPending && !slides) || (!groupPending && !group?.success))
    redirect("/home");

  const story =
    group?.success && itemised
      ? storyOf(group.data, itemised.currency, t, locale)
      : undefined;

  return (
    <div
      className="itemised-motion dark fixed inset-0 z-60 flex justify-center bg-black text-zinc-50 sm:py-8"
      style={storyTheme}
    >
      <div className="relative h-full w-full max-w-full overflow-hidden bg-zinc-950 select-none sm:aspect-9/16 sm:w-auto sm:rounded-4xl">
        {story && itemised && slides ? (
          <StoryPlayer story={story} itemised={itemised} slides={slides} />
        ) : (
          <>
            <TopBar />
            <LoaderCircle className="absolute inset-0 m-auto size-6 animate-spin text-zinc-500" />
          </>
        )}
      </div>
    </div>
  );
}

function TopBar() {
  const t = useTranslations();
  return (
    <header className="absolute inset-x-5 top-7 z-20 flex items-center justify-between text-xs text-zinc-400">
      <span className="flex items-center gap-2">
        <FlatsbyCat animate={false} className="h-5" />
        Flatsby
      </span>
      <Link
        href="/home"
        aria-label={t("itemised.close")}
        className="-m-2 p-2 text-zinc-400 transition-colors hover:text-zinc-50"
      >
        <X className="size-5" />
      </Link>
    </header>
  );
}

function StoryPlayer({
  story,
  itemised,
  slides,
}: {
  story: Story;
  itemised: Itemised;
  slides: ItemisedSlide[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const reportUse = useReportItemisedUse(story.groupId);
  const finished = useRef(false);
  const changedAt = useRef(0);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<
    Partial<Record<ItemisedQuestion, number>>
  >({});
  const slide = slides[index] ?? "cover";

  const go = (to: number) => {
    const next = Math.min(Math.max(0, to), slides.length - 1);
    if (slides[next] === "receipt" && !finished.current) {
      finished.current = true;
      reportUse("finished");
    }
    changedAt.current = performance.now();
    setIndex(next);
  };

  const settling = () =>
    performance.now() - changedAt.current < SLIDE_TAP_GUARD_MS;

  const tap = (to: number) => () => {
    if (!settling()) go(to);
  };

  const question = guessQuestionOf[slide];
  const onGuess = question !== undefined;
  const awaitingGuess = onGuess && !yourGuess(itemised, question, story.me);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "ArrowRight" && !awaitingGuess) go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === "Escape") router.push("/home");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const next = () => go(index + 1);
  const props = { story, itemised };

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {t("itemised.progress", { current: index + 1, total: slides.length })}
      </p>
      <div
        aria-hidden="true"
        className="absolute inset-x-5 top-4 z-20 flex gap-1"
      >
        {slides.map((name, position) => (
          <span
            key={name}
            className={cn(
              "h-0.5 flex-1 rounded-full transition-colors duration-300",
              position <= index ? "bg-zinc-50" : "bg-zinc-50/20",
            )}
            style={{ transitionTimingFunction: EASE }}
          />
        ))}
      </div>
      <TopBar />
      {!onGuess && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("itemised.back")}
            onClick={tap(index - 1)}
            className="absolute inset-y-0 left-0 z-0 w-1/3 cursor-w-resize outline-none"
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("itemised.next")}
            onClick={tap(index + 1)}
            className="absolute inset-y-0 right-0 z-0 w-2/3 cursor-e-resize outline-none"
          />
        </>
      )}
      <div
        key={slide}
        className="pointer-events-none absolute inset-x-6 top-16 bottom-7 z-10 flex flex-col"
      >
        {question ? (
          <GuessSlide
            {...props}
            question={question}
            {...guessPosition(slides, slide)}
            attempted={attempts[question]}
            settling={settling}
            onAttempt={(value) =>
              setAttempts((all) => ({ ...all, [question]: value }))
            }
            onDone={next}
          />
        ) : (
          <SlideView slide={slide} slides={slides} onNext={next} {...props} />
        )}
      </div>
    </>
  );
}

function SlideView({
  slide,
  slides,
  onNext,
  ...props
}: {
  slide: ItemisedSlide;
  slides: ItemisedSlide[];
  onNext: () => void;
  story: Story;
  itemised: Itemised;
}) {
  switch (slide) {
    case "cover":
      return <CoverSlide {...props} onStart={onNext} />;
    case "items":
      return <ItemsSlide {...props} />;
    case "anthem":
      return <AnthemSlide {...props} />;
    case "type":
      return <TypeSlide {...props} />;
    case "wait":
      return <WaitSlide {...props} />;
    case "money":
      return <MoneySlide {...props} />;
    case "chores":
      return <ChoresSlide {...props} />;
    case "bookends":
      return <BookendsSlide {...props} />;
    case "receipt":
      return <ReceiptSlide {...props} slides={slides} />;
    default:
      return null;
  }
}
