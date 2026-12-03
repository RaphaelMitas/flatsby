"use client";

import type {
  Itemised,
  ItemisedGuess,
  ItemisedQuestion,
} from "@flatsby/validators/itemised";
import { Fragment, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { itemisedGuessMutation } from "@flatsby/api/itemisedCache";
import { cn } from "@flatsby/ui";
import { initials } from "@flatsby/ui/lib/initials";
import { Slider } from "@flatsby/ui/slider";
import { toast } from "@flatsby/ui/toast";
import {
  closestGuess,
  GUESS_HEADROOM,
  guessesFor,
  guessScales,
  guessStart,
  placedGuesses,
  truthOf,
  yourGuess,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { useTRPC } from "~/trpc/react";
import { Huge, Kicker, Spacer, StoryButton } from "./StoryParts";
import { itemisedInput, useLiveGuesses } from "./useItemised";

export function GuessSlide({
  story,
  itemised,
  question,
  current,
  total,
  onDone,
}: {
  story: Story;
  itemised: Itemised;
  question: ItemisedQuestion;
  current: number;
  total: number;
  onDone: () => void;
}) {
  const t = useTranslations();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { max, step } = guessScales[question];
  const [value, setValue] = useState(guessStart(question));
  const { mutate } = useMutation(
    trpc.itemised.guess.mutationOptions(
      itemisedGuessMutation(
        queryClient,
        trpc.itemised.get.queryKey(itemisedInput(story.groupId)),
        story.me,
        { onFailure: () => toast.error(t("itemised.guess.failed")) },
      ),
    ),
  );
  useLiveGuesses(story.groupId);

  const mine = yourGuess(itemised, question, story.me);
  const others = guessesFor(itemised, question).filter(
    (guess) => guess.groupMemberId !== story.me,
  );
  const shown = story.format(question, mine?.value ?? value);

  return (
    <>
      <Kicker>{t("itemised.guess.kicker", { current, total })}</Kicker>
      <h2 className="mt-3 text-2xl leading-tight font-bold tracking-tight">
        {t(`itemised.guess.${question}`)}
      </h2>
      <Spacer />
      <Huge className="text-center">{shown}</Huge>
      {mine ? (
        <p className="mt-6 text-center text-sm text-zinc-400">
          {t("itemised.guess.yours", { value: shown })}
        </p>
      ) : (
        <>
          <Slider
            className="pointer-events-auto mt-8 py-2"
            value={[value]}
            max={max}
            step={step}
            onValueChange={([next]) => setValue(next ?? 0)}
            aria-label={t(`itemised.guess.${question}`)}
          />
          <div className="mt-2 flex justify-between text-xs text-zinc-400 tabular-nums">
            <span>{story.format(question, 0)}</span>
            <span>{story.format(question, max)}</span>
          </div>
        </>
      )}
      <Spacer />
      <LockedIn story={story} guesses={others} />
      {mine ? (
        <StoryButton onClick={onDone}>{t("itemised.next")}</StoryButton>
      ) : (
        <StoryButton
          onClick={() => {
            mutate({
              groupId: story.groupId,
              year: itemised.year,
              question,
              value,
            });
            onDone();
          }}
        >
          {t("itemised.guess.lockIn", { value: shown })}
        </StoryButton>
      )}
    </>
  );
}

function LockedIn({
  story,
  guesses,
}: {
  story: Story;
  guesses: ItemisedGuess[];
}) {
  const t = useTranslations();
  const names = guesses.map((guess) => story.nameOf(guess.groupMemberId));

  return (
    <div className="mb-4 flex items-center justify-between gap-3 text-sm text-zinc-400">
      <span>
        {names.length > 0
          ? t("itemised.guess.lockedIn", {
              names: names.join(", "),
              count: names.length,
            })
          : t("itemised.guess.nobodyYet")}
      </span>
      <span className="flex shrink-0">
        {guesses.map((guess) => (
          <span
            key={guess.groupMemberId}
            className="animate-in zoom-in-50 -ml-1.5 grid size-7 place-items-center rounded-full border-2 border-zinc-950 bg-zinc-800 text-xs font-semibold text-zinc-50 first:ml-0"
          >
            {initials(story.nameOf(guess.groupMemberId), 1)}
          </span>
        ))}
      </span>
    </div>
  );
}

export function GuessResult({
  story,
  itemised,
  question,
}: {
  story: Story;
  itemised: Itemised;
  question: ItemisedQuestion;
}) {
  const t = useTranslations();
  const truth = truthOf(itemised, question);
  const placed = placedGuesses(itemised, question);
  if (!placed || placed.length === 0) return null;

  const top =
    Math.max(truth, ...placed.map((guess) => guess.value)) * GUESS_HEADROOM;
  const at = (value: number) => ({ left: `${(value / top) * 100}%` });
  const closest = closestGuess(placed, truth);

  return (
    <div className="animate-in fade-in mt-6 duration-500">
      <div className="relative h-18">
        <span className="absolute inset-x-0 top-7 h-px bg-zinc-800" />
        {placed.map((guess, rank) => (
          <Fragment key={guess.groupMemberId}>
            <span
              className="absolute top-5 h-3.5 w-px bg-zinc-400"
              style={at(guess.value)}
            />
            <span
              className={cn(
                "absolute -translate-x-1/2 text-xs whitespace-nowrap text-zinc-400",
                rank % 2 ? "top-14" : "top-10",
              )}
              style={at(guess.value)}
            >
              {story.nameOf(guess.groupMemberId)}
            </span>
          </Fragment>
        ))}
        <span
          className="animate-in fade-in slide-in-from-top-2 absolute top-2 h-7 w-0.5 bg-zinc-50 duration-700"
          style={at(truth)}
        />
        <span
          className="absolute -top-2 -translate-x-1/2 text-xs font-bold whitespace-nowrap tabular-nums"
          style={at(truth)}
        >
          {story.format(question, truth)}
        </span>
      </div>
      {closest !== undefined && (
        <p className="mt-1 text-sm text-zinc-400">
          {closest === story.me
            ? t("itemised.reveal.youClosest")
            : t("itemised.reveal.closest", { name: story.nameOf(closest) })}
        </p>
      )}
    </div>
  );
}
