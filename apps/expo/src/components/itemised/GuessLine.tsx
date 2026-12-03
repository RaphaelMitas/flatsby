import type { PersonLookup } from "@flatsby/validators/expenses/formatting";
import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import {
  closestGuess,
  formatGuess,
  GUESS_HEADROOM,
  placedGuesses,
  truthOf,
} from "@flatsby/validators/itemised";

import { Sub } from "./StoryText";

const LABEL_WIDTH = 64;

export interface StoryPeople {
  meId: number;
  person: PersonLookup;
}

export const firstNameOf = ({ person }: StoryPeople, groupMemberId: number) =>
  person(groupMemberId).name.split(" ")[0] ?? "";

export function GuessLine({
  itemised,
  question,
  people,
}: {
  itemised: Itemised;
  question: ItemisedQuestion;
  people: StoryPeople;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [width, setWidth] = useState(0);
  const guesses = placedGuesses(itemised, question);
  if (!guesses || guesses.length === 0) return null;

  const truth = truthOf(itemised, question);
  const closest = closestGuess(guesses, truth);
  const top =
    Math.max(truth, ...guesses.map(({ value }) => value)) * GUESS_HEADROOM;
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
    <Animated.View entering={FadeIn.duration(400)} className="mt-4">
      <View
        className="h-20"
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
                <Text
                  numberOfLines={1}
                  className="text-muted-foreground absolute text-center text-xs"
                  style={{
                    left: labelLeft(at(value)),
                    width: LABEL_WIDTH,
                    top: rows[index] === 1 ? 56 : 40,
                  }}
                >
                  {firstNameOf(people, groupMemberId)}
                </Text>
              </View>
            ))}
            <View
              className="bg-foreground absolute top-3 h-8 w-0.5"
              style={{ left: at(truth) }}
            />
            <Text
              numberOfLines={1}
              className="text-foreground absolute top-0 text-center text-xs font-bold"
              style={{ left: labelLeft(at(truth)), width: LABEL_WIDTH }}
            >
              {formatGuess(question, truth, itemised.currency, locale)}
            </Text>
          </>
        )}
      </View>
      {closest !== undefined && (
        <Sub>
          {closest === people.meId
            ? t("itemised.reveal.youClosest")
            : t("itemised.reveal.closest", {
                name: firstNameOf(people, closest),
              })}
        </Sub>
      )}
    </Animated.View>
  );
}
