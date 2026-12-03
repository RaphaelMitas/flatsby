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
import { Slider } from "@flatsby/ui/slider";
import { toast } from "@flatsby/ui/toast";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import {
  firstName,
  guessesFor,
  guessLine,
  guessScales,
  guessStart,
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
        {
          onFailure: (message) =>
            toast.error(message ?? t("itemised.guess.failed")),
        },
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
  const people = guesses.map((guess) => ({
    id: guess.groupMemberId,
    ...story.person(guess.groupMemberId),
  }));
  const names = people.map((person) => firstName(person.name));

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
        {people.map(({ id, ...person }) => (
          <UserAvatar
            key={id}
            {...person}
            size="sm"
            className="animate-in zoom-in-50 -ml-1.5 size-7 border-2 border-zinc-950 font-semibold text-zinc-50 first:ml-0"
          />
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
  const line = guessLine(itemised, question);
  if (!line) return null;

  const at = (fraction: number) => ({ left: `${fraction * 100}%` });

  return (
    <div className="animate-in fade-in mt-6 duration-500">
      <div className="relative h-18">
        <span className="absolute inset-x-0 top-7 h-px bg-zinc-800" />
        {line.marks.map(({ groupMemberId, at: fraction, row }) => (
          <Fragment key={groupMemberId}>
            <span
              className="absolute top-5 h-3.5 w-px bg-zinc-400"
              style={at(fraction)}
            />
            <span
              className={cn(
                "absolute -translate-x-1/2 text-xs whitespace-nowrap text-zinc-400",
                row === 1 ? "top-14" : "top-10",
              )}
              style={at(fraction)}
            >
              {firstName(story.person(groupMemberId).name)}
            </span>
          </Fragment>
        ))}
        <span
          className="animate-in fade-in slide-in-from-top-2 absolute top-2 h-7 w-0.5 bg-zinc-50 duration-700"
          style={at(line.truth)}
        />
        <span
          className="absolute -top-2 -translate-x-1/2 text-xs font-bold whitespace-nowrap tabular-nums"
          style={at(line.truth)}
        >
          {story.format(question, truthOf(itemised, question))}
        </span>
      </div>
      {line.closest !== undefined && (
        <p className="mt-1 text-sm text-zinc-400">
          {line.closest === story.me
            ? t("itemised.reveal.youClosest")
            : t("itemised.reveal.closest", {
                name: firstName(story.person(line.closest).name),
              })}
        </p>
      )}
    </div>
  );
}
