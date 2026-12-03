import type { PersonLookup } from "@flatsby/validators/expenses/formatting";
import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import {
  closestText,
  firstName,
  formatGuess,
  GUESS_LABEL_WIDTH,
  guessLine,
  MOTION,
  truthOf,
} from "@flatsby/validators/itemised";

import { COUNTED, Grow, Rise } from "./motion";
import { Sub } from "./StoryText";

const BASELINE_MS = 300;
const DROP_MS = 360;
const DROP = 8;

export interface StoryPeople {
  meId: number;
  person: PersonLookup;
}

export function GuessLine({
  itemised,
  question,
  people,
  delay = COUNTED,
}: {
  itemised: Itemised;
  question: ItemisedQuestion;
  people: StoryPeople;
  delay?: number;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [width, setWidth] = useState(0);
  const line = guessLine(itemised, question);
  if (!line) return null;

  const nameOf = (groupMemberId: number) =>
    firstName(people.person(groupMemberId).name);
  const closest = closestText(line.closest, people.meId, people.person, t);
  const labelFrame = (anchor: number) => ({
    left: (anchor - GUESS_LABEL_WIDTH / 2) * width,
    width: GUESS_LABEL_WIDTH * width,
  });
  const ticks = delay + BASELINE_MS;
  const truth = ticks + line.marks.length * MOTION.stagger;

  return (
    <View className="mt-4">
      <View
        className="h-20"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <>
            <Grow
              delay={delay}
              duration={BASELINE_MS}
              className="bg-muted absolute inset-x-0 top-8 h-px"
            />
            {line.marks.map(({ groupMemberId, at, label, row }, index) => (
              <Rise
                key={groupMemberId}
                delay={ticks + index * MOTION.stagger}
                duration={DROP_MS}
                from={-DROP}
                className="absolute inset-0"
              >
                <View
                  className="bg-muted-foreground absolute top-6 h-4 w-px"
                  style={{ left: at * width }}
                />
                <Text
                  numberOfLines={1}
                  className="text-muted-foreground absolute text-center text-xs"
                  style={{ ...labelFrame(label), top: row === 1 ? 56 : 40 }}
                >
                  {nameOf(groupMemberId)}
                </Text>
              </Rise>
            ))}
            <Rise
              delay={truth}
              duration={DROP_MS}
              from={-MOTION.rise}
              className="absolute inset-0"
            >
              <View
                className="bg-foreground absolute top-3 h-8 w-0.5"
                style={{ left: line.truth * width }}
              />
              <Text
                numberOfLines={1}
                className="text-foreground absolute top-0 text-center text-xs font-bold"
                style={labelFrame(line.truthLabel)}
              >
                {formatGuess(
                  question,
                  truthOf(itemised, question),
                  itemised.currency,
                  locale,
                )}
              </Text>
            </Rise>
          </>
        )}
      </View>
      {closest && (
        <Rise delay={truth + DROP_MS} from={0}>
          <Sub>{closest}</Sub>
        </Rise>
      )}
    </View>
  );
}
