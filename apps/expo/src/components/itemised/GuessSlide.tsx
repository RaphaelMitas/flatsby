import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Slider } from "@expo/ui/community/slider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { itemisedGuessMutation } from "@flatsby/api/itemisedCache";
import {
  guessesFor,
  guessScales,
  yourGuess,
} from "@flatsby/validators/itemised";

import type { CalendarPeople } from "~/components/calendar/CalendarPeople";
import { MemberAvatar } from "~/components/expenses/MemberAvatar";
import { Button } from "~/lib/ui/button";
import { useTheme } from "~/lib/ui/theme";
import { cn } from "~/lib/utils";
import { trpc } from "~/utils/api";
import { useGuessFormat, useStoryNames } from "./GuessLine";
import { itemisedOptions } from "./itemisedQuery";
import { Huge, Kicker, Mid, Sub } from "./StoryText";

const LIVE_GUESSES_MS = 4000;

const startValue = (question: ItemisedQuestion) => {
  const { max, step } = guessScales[question];
  return Math.round(max / 3 / step) * step;
};

export function GuessSlide({
  groupId,
  itemised,
  question,
  current,
  total,
  people,
  next,
}: {
  groupId: number;
  itemised: Itemised;
  question: ItemisedQuestion;
  current: number;
  total: number;
  people: CalendarPeople;
  next: () => void;
}) {
  const t = useTranslations();
  const { tokens } = useTheme();
  const queryClient = useQueryClient();
  const format = useGuessFormat(itemised);
  const nameOf = useStoryNames(people);
  const options = itemisedOptions(groupId);
  useQuery({ ...options, refetchInterval: LIVE_GUESSES_MS });
  const guess = useMutation(
    trpc.itemised.guess.mutationOptions(
      itemisedGuessMutation(queryClient, options.queryKey, people.meId, {
        onFailure: (message) =>
          Alert.alert(t("common.error"), message ?? t("itemised.guess.failed")),
      }),
    ),
  );
  const { max, step } = guessScales[question];
  const [value, setValue] = useState(() => startValue(question));
  const mine = yourGuess(itemised, question, people.meId);
  const lockedIn = guessesFor(itemised, question).map(
    ({ groupMemberId }) => groupMemberId,
  );

  const lockIn = () => {
    guess.mutate({ groupId, year: itemised.year, question, value });
    next();
  };

  return (
    <View className="flex-1">
      <Kicker>{t("itemised.guess.kicker", { current, total })}</Kicker>
      <View className="mt-3.5">
        <Mid>{t(`itemised.guess.${question}`)}</Mid>
      </View>
      <View className="flex-1 justify-center">
        <View className="items-center">
          <Huge>{format(question, mine?.value ?? value)}</Huge>
        </View>
        {!mine && (
          <View className="mt-6 gap-2">
            <Slider
              accessibilityLabel={t(`itemised.guess.${question}`)}
              value={value}
              minimumValue={0}
              maximumValue={max}
              step={step}
              minimumTrackTintColor={tokens.foreground}
              maximumTrackTintColor={tokens.muted}
              thumbTintColor={tokens.foreground}
              onValueChange={(picked) =>
                setValue(Math.round(picked / step) * step)
              }
            />
            <View className="flex-row justify-between">
              <Text className="text-muted-foreground text-xs">
                {format(question, 0)}
              </Text>
              <Text className="text-muted-foreground text-xs">
                {format(question, max)}
              </Text>
            </View>
          </View>
        )}
      </View>
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <Text className="text-muted-foreground flex-1 text-sm">
          {lockedIn.length === 0
            ? t("itemised.guess.nobodyYet")
            : t("itemised.guess.lockedIn", {
                names: lockedIn.map(nameOf).join(", "),
                count: lockedIn.length,
              })}
        </Text>
        <View className="flex-row">
          {lockedIn.map((groupMemberId, index) => (
            <View
              key={groupMemberId}
              className={cn(
                "border-background rounded-full border-2",
                index > 0 && "-ml-2",
              )}
            >
              <MemberAvatar
                person={people.person(groupMemberId)}
                className="size-7"
                textClassName="text-xs"
              />
            </View>
          ))}
        </View>
      </View>
      {mine ? (
        <View className="gap-3">
          <Sub>
            {t("itemised.guess.yours", {
              value: format(question, mine.value ?? 0),
            })}
          </Sub>
          <Button
            title={t("itemised.next")}
            onPress={next}
            className="h-12 rounded-xl"
            textClassName="font-semibold"
          />
        </View>
      ) : (
        <View className="gap-1">
          <Button
            testID={`itemised-lock-in-${question}`}
            title={t("itemised.guess.lockIn", {
              value: format(question, value),
            })}
            onPress={lockIn}
            className="h-12 rounded-xl"
            textClassName="font-semibold"
          />
          <Pressable
            accessibilityRole="button"
            onPress={next}
            className="items-center py-3 active:opacity-70"
          >
            <Text className="text-muted-foreground text-sm font-medium">
              {t("itemised.guess.skip")}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
