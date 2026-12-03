import type { Itemised, ItemisedQuestion } from "@flatsby/validators/itemised";
import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Slider } from "@expo/ui/community/slider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "use-intl";

import { itemisedGuessMutation } from "@flatsby/api/itemisedCache";
import {
  firstName,
  formatGuess,
  guessesFor,
  guessScales,
  guessStart,
  LIVE_GUESSES_MS,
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
  people: StoryPeople;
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
  const [value, setValue] = useState(() => guessStart(question));
  const format = (amount: number) =>
    formatGuess(question, amount, itemised.currency, locale);
  const mine = yourGuess(itemised, question, people.meId);
  const others = guessesFor(itemised, question)
    .map(({ groupMemberId }) => groupMemberId)
    .filter((groupMemberId) => groupMemberId !== people.meId);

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
          <Huge>{format(mine?.value ?? value)}</Huge>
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
          {others.length === 0
            ? t("itemised.guess.nobodyYet")
            : t("itemised.guess.lockedIn", {
                count: others.length,
                names: others
                  .map((groupMemberId) =>
                    firstName(people.person(groupMemberId).name),
                  )
                  .join(", "),
              })}
        </Text>
        <View className="flex-row">
          {others.map((groupMemberId, index) => (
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
            {t("itemised.guess.yours", { value: format(mine.value ?? 0) })}
          </Sub>
          <Button
            title={t("itemised.next")}
            onPress={next}
            className="h-12 rounded-xl"
            textClassName="font-semibold"
          />
        </View>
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
