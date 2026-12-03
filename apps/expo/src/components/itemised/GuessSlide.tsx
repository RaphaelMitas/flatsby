import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Slider } from "@expo/ui/community/slider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "use-intl";

import { itemisedGuessMutation } from "@flatsby/api/itemisedCache";
import {
  formatGuess,
  guessScales,
  guessStart,
  LIVE_GUESSES_MS,
  lockedInText,
  yourGuess,
} from "@flatsby/validators/itemised";

import type { StoryPeople } from "./GuessLine";
import { MemberAvatar } from "~/components/expenses/MemberAvatar";
import { Button } from "~/lib/ui/button";
import { useTheme } from "~/lib/ui/theme";
import { cn } from "~/lib/utils";
import { trpc } from "~/utils/api";
import { itemisedOptions } from "./itemisedQuery";
import { Huge, Kicker, Mid, Sub } from "./StoryText";

export function GuessSlide({
  groupId,
  itemised,
  question,
  position,
  people,
  attempted,
  settled,
  onLockIn,
  next,
}: {
  groupId: number;
  itemised: Itemised;
  question: ItemisedQuestion;
  position: { current: number; total: number };
  people: StoryPeople;
  attempted: number | undefined;
  settled: () => boolean;
  onLockIn: (value: number) => void;
  next: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { tokens } = useTheme();
  const queryClient = useQueryClient();
  const options = itemisedOptions(groupId);
  const guess = useMutation(
    trpc.itemised.guess.mutationOptions(
      itemisedGuessMutation(queryClient, options.queryKey, people.meId, {
        onFailure: (message) =>
          Alert.alert(t("common.error"), message ?? t("itemised.guess.failed")),
      }),
    ),
  );
  useQuery({
    ...options,
    refetchInterval: guess.isPending ? false : LIVE_GUESSES_MS,
  });
  const { max, step } = guessScales[question];
  const [picked, setPicked] = useState(() => guessStart(question));
  const value = attempted ?? picked;
  const format = (amount: number) =>
    formatGuess(question, amount, itemised.currency, locale);
  const mine = yourGuess(itemised, question, people.meId);
  const lockedIn = lockedInText(
    itemised,
    question,
    people.meId,
    people.person,
    t,
  );

  const lockIn = () => {
    if (!settled()) return;
    guess.mutate({ groupId, year: itemised.year, question, value });
    onLockIn(value);
  };

  return (
    <View className="flex-1">
      <Kicker>{t("itemised.guess.kicker", position)}</Kicker>
      <View className="mt-3.5">
        <Mid>{t(`itemised.guess.${question}`)}</Mid>
      </View>
      <View className="flex-1 justify-center">
        <View className="items-center">
          <Huge>{format(mine?.value ?? value)}</Huge>
        </View>
        {mine ? (
          <View className="mt-6 items-center">
            <Sub>
              {t("itemised.guess.yours", { value: format(mine.value ?? 0) })}
            </Sub>
          </View>
        ) : (
          <View className="mt-6 gap-2">
            <Slider
              accessibilityLabel={t(`itemised.guess.${question}`)}
              value={value}
              minimumValue={0}
              maximumValue={max}
              step={step}
              disabled={attempted !== undefined}
              minimumTrackTintColor={tokens.foreground}
              maximumTrackTintColor={tokens.muted}
              thumbTintColor={tokens.foreground}
              onValueChange={(moved) =>
                setPicked(Math.round(moved / step) * step)
              }
            />
            <View className="flex-row justify-between">
              <Text className="text-muted-foreground text-xs">{format(0)}</Text>
              <Text className="text-muted-foreground text-xs">
                {format(max)}
              </Text>
            </View>
          </View>
        )}
      </View>
      <View className="mb-4 flex-row items-center justify-between gap-3">
        <Text className="text-muted-foreground flex-1 text-sm">
          {lockedIn.text}
        </Text>
        <View className="flex-row">
          {lockedIn.others.map((groupMemberId, index) => (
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
        <Button
          title={t("itemised.next")}
          onPress={next}
          className="h-12 rounded-xl"
          textClassName="font-semibold"
        />
      ) : (
        <Button
          testID={`itemised-lock-in-${question}`}
          title={t("itemised.guess.lockIn", { value: format(value) })}
          onPress={lockIn}
          className="h-12 rounded-xl"
          textClassName="font-semibold"
        />
      )}
    </View>
  );
}
