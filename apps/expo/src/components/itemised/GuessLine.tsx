import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import {
  closestGuess,
  formatGuess,
  guessesFor,
  truthOf,
} from "@flatsby/validators/itemised";

import type { CalendarPeople } from "~/components/calendar/CalendarPeople";
import { Sub } from "./StoryText";

const LABEL_WIDTH = 72;
const HEADROOM = 1.1;

export function useGuessFormat(itemised: Itemised) {
  const locale = useLocale();
  return (question: ItemisedQuestion, value: number) =>
    formatGuess(question, value, itemised.currency, locale);
}

const firstName = (name: string) => name.split(" ")[0] ?? name;

export function useStoryNames(people: CalendarPeople) {
  const t = useTranslations();
  return (groupMemberId: number) =>
    groupMemberId === people.meId
      ? t("itemised.reveal.you")
      : firstName(people.person(groupMemberId).name);
}

export function GuessLine({
  itemised,
  question,
  people,
}: {
  itemised: Itemised;
  question: ItemisedQuestion;
  people: CalendarPeople;
}) {
  const t = useTranslations();
  const format = useGuessFormat(itemised);
  const nameOf = useStoryNames(people);
  const [width, setWidth] = useState(0);
  const truth = truthOf(itemised, question);
  const guesses = guessesFor(itemised, question)
    .flatMap((guess) =>
      guess.value === null ? [] : [{ ...guess, value: guess.value }],
    )
    .sort((a, b) => a.value - b.value);
  if (guesses.length === 0) return null;

  const closest = closestGuess(guesses, truth);
  const top = Math.max(truth, ...guesses.map(({ value }) => value)) * HEADROOM;
  const at = (value: number) => (top === 0 ? 0 : (value / top) * width);
  const labelLeft = (x: number) =>
    Math.min(Math.max(0, x - LABEL_WIDTH / 2), width - LABEL_WIDTH);
  const rows: number[] = [];
  for (const [index, guess] of guesses.entries()) {
    const previous = guesses[index - 1];
    const crowded =
      previous !== undefined &&
      at(guess.value) - at(previous.value) < LABEL_WIDTH &&
      rows[index - 1] === 0;
    rows.push(crowded ? 1 : 0);
  }

  return (
    <Animated.View entering={FadeIn.delay(300).duration(400)} className="mt-4">
      <View
        className="h-28"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <>
            <View className="bg-muted absolute inset-x-0 top-8 h-px" />
            {guesses.map(({ groupMemberId, value }, index) => (
              <View key={groupMemberId}>
                <View
                  className="bg-muted-foreground absolute top-6 h-4 w-px"
                  style={{ left: at(value) }}
                />
                <View
                  className="absolute items-center"
                  style={{
                    left: labelLeft(at(value)),
                    width: LABEL_WIDTH,
                    top: rows[index] === 1 ? 70 : 40,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    className="text-muted-foreground text-xs"
                  >
                    {nameOf(groupMemberId)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-muted-foreground text-xs"
                  >
                    {format(question, value)}
                  </Text>
                </View>
              </View>
            ))}
            <View
              className="bg-foreground absolute top-3 h-8 w-0.5"
              style={{ left: at(truth) }}
            />
            <View
              className="absolute top-0 items-center"
              style={{ left: labelLeft(at(truth)), width: LABEL_WIDTH }}
            >
              <Text
                numberOfLines={1}
                className="text-foreground text-xs font-bold"
              >
                {format(question, truth)}
              </Text>
            </View>
          </>
        )}
      </View>
      {closest !== undefined && (
        <Sub>
          {closest === people.meId
            ? t("itemised.reveal.youClosest")
            : t("itemised.reveal.closest", { name: nameOf(closest) })}
        </Sub>
      )}
    </Animated.View>
  );
}
