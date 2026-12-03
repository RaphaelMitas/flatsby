"use client";

import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { Fragment, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { itemisedGuessMutation } from "@flatsby/api/itemisedCache";
import { cn } from "@flatsby/ui";
import { Slider } from "@flatsby/ui/slider";
import { toast } from "@flatsby/ui/toast";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import {
  closestText,
  firstName,
  GUESS_LABEL_WIDTH,
  guessLine,
  guessScales,
  guessStart,
  itemisedInput,
  lockedInText,
  truthOf,
  yourGuess,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { useTRPC } from "~/trpc/react";
import { Huge, Kicker, Spacer, StoryButton } from "./StoryParts";
import { useLiveGuesses } from "./useItemised";

export function GuessSlide({
  story,
  itemised,
  question,
  current,
  total,
  attempted,
  settling,
  onAttempt,
  onDone,
}: {
  story: Story;
  itemised: Itemised;
  question: ItemisedQuestion;
  current: number;
  total: number;
  attempted: number | undefined;
  settling: () => boolean;
  onAttempt: (value: number) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { max, step } = guessScales[question];
  const [value, setValue] = useState(guessStart(question));
  const { mutate, isPending } = useMutation(
    trpc.itemised.guess.mutationOptions(
      itemisedGuessMutation(
        queryClient,
        trpc.itemised.get.queryKey(itemisedInput(story.groupId)),
        story.me,
        {
          onFailure: (message) =>
            toast.error(message ?? t("itemised.guess.failed")),
        },
      ),
    ),
  );
  useLiveGuesses(story.groupId, isPending);

  const mine = yourGuess(itemised, question, story.me);
  const guess = mine?.value ?? attempted ?? value;
  const shown = story.format(question, guess);
  const lockedIn = lockedInText(itemised, question, story.me, story.person, t);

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
            value={[guess]}
            max={max}
            step={step}
            disabled={attempted !== undefined}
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
      <div className="mb-4 flex items-center justify-between gap-3 text-sm text-zinc-400">
        <span>{lockedIn.text}</span>
        <span className="flex shrink-0">
          {lockedIn.others.map((groupMemberId) => (
            <UserAvatar
              key={groupMemberId}
              {...story.person(groupMemberId)}
              size="sm"
              className="animate-in zoom-in-50 -ml-1.5 size-7 border-2 border-zinc-950 font-semibold first:ml-0"
            />
          ))}
        </span>
      </div>
      {mine ? (
        <StoryButton onClick={onDone}>{t("itemised.next")}</StoryButton>
      ) : (
        <StoryButton
          onClick={() => {
            if (settling()) return;
            onAttempt(guess);
            mutate({
              groupId: story.groupId,
              year: itemised.year,
              question,
              value: guess,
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

const percent = (fraction: number) => `${fraction * 100}%`;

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
  const line = guessLine(itemised, question);
  if (!line) return null;

  const label = (anchor: number) => ({
    left: percent(anchor),
    width: percent(GUESS_LABEL_WIDTH),
  });

  return (
    <div className="animate-in fade-in mt-6 duration-500">
      <div className="relative h-18">
        <span className="absolute inset-x-0 top-7 h-px bg-zinc-800" />
        {line.marks.map(({ groupMemberId, at, label: anchor, row }) => (
          <Fragment key={groupMemberId}>
            <span
              className="absolute top-5 h-3.5 w-px bg-zinc-400"
              style={{ left: percent(at) }}
            />
            <span
              className={cn(
                "absolute -translate-x-1/2 truncate text-center text-xs text-zinc-400",
                row === 1 ? "top-14" : "top-10",
              )}
              style={label(anchor)}
            >
              {firstName(story.person(groupMemberId).name)}
            </span>
          </Fragment>
        ))}
        <span
          className="animate-in fade-in slide-in-from-top-2 absolute top-2 h-7 w-0.5 bg-zinc-50 duration-700"
          style={{ left: percent(line.truth) }}
        />
        <span
          className="absolute -top-2 -translate-x-1/2 truncate text-center text-xs font-bold tabular-nums"
          style={label(line.truthLabel)}
        >
          {story.format(question, truthOf(itemised, question))}
        </span>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {closestText(line.closest, story.me, story.person, t)}
      </p>
    </div>
  );
}
