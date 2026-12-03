import type { PersonLookup } from "@flatsby/validators/expenses/formatting";
import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useLocale, useTranslations } from "use-intl";

import {
  firstName,
  formatGuess,
  guessLine,
  truthOf,
} from "@flatsby/validators/itemised";

import { Sub } from "./StoryText";

const LABEL_WIDTH = 64;

export interface StoryPeople {
  meId: number;
  person: PersonLookup;
}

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
  const line = guessLine(itemised, question);
  if (!line) return null;

  const nameOf = (groupMemberId: number) =>
    firstName(people.person(groupMemberId).name);
  const labelLeft = (at: number) =>
    Math.min(Math.max(0, at * width - LABEL_WIDTH / 2), width - LABEL_WIDTH);

  return (
    <Animated.View entering={FadeIn.duration(400)} className="mt-4">
      <View
        className="h-20"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <>
            <View className="bg-muted absolute inset-x-0 top-8 h-px" />
            {line.marks.map(({ groupMemberId, at, row }) => (
              <View key={groupMemberId}>
                <View
                  className="bg-muted-foreground absolute top-6 h-4 w-px"
                  style={{ left: at * width }}
                />
                <Text
                  numberOfLines={1}
                  className="text-muted-foreground absolute text-center text-xs"
                  style={{
                    left: labelLeft(at),
                    width: LABEL_WIDTH,
                    top: row === 1 ? 56 : 40,
                  }}
                >
                  {nameOf(groupMemberId)}
                </Text>
              </View>
            ))}
            <View
              className="bg-foreground absolute top-3 h-8 w-0.5"
              style={{ left: line.truth * width }}
            />
            <Text
              numberOfLines={1}
              className="text-foreground absolute top-0 text-center text-xs font-bold"
              style={{ left: labelLeft(line.truth), width: LABEL_WIDTH }}
            >
              {formatGuess(
                question,
                truthOf(itemised, question),
                itemised.currency,
                locale,
              )}
            </Text>
          </>
        )}
      </View>
      {line.closest !== undefined && (
        <Sub>
          {line.closest === people.meId
            ? t("itemised.reveal.youClosest")
            : t("itemised.reveal.closest", { name: nameOf(line.closest) })}
        </Sub>
      )}
    </Animated.View>
  );
}
