import type { GroupWithAccess } from "@flatsby/api";
import type { ItemisedQuestion } from "@flatsby/validators/itemised";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { personLookup } from "@flatsby/validators/expenses/formatting";
import {
  guessPosition,
  guessQuestionOf,
  SLIDE_TAP_GUARD_MS,
  slidesOf,
  yourGuess,
} from "@flatsby/validators/itemised";

import Icon from "~/lib/ui/custom/icons/Icon";
import { SafeAreaView } from "~/lib/ui/safe-area";
import { trpc } from "~/utils/api";
import { useCloseScreen } from "~/utils/useCloseScreen";
import { usageEvent } from "~/utils/useRefetchStaleOnFocus";
import { ChoresSlide } from "./ChoresSlide";
import { CoverCat, CoverSlide } from "./CoverSlide";
import { GuessSlide } from "./GuessSlide";
import { itemisedOptions } from "./itemisedQuery";
import {
  AnthemSlide,
  BookendsSlide,
  ItemsSlide,
  TypeSlide,
  WaitSlide,
} from "./ItemsSlides";
import { MoneySlide } from "./MoneySlide";
import { ReceiptSlide } from "./ReceiptSlide";

function ProgressBar({ filled }: { filled: boolean }) {
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    fill.set(withTiming(filled ? 1 : 0, { duration: 300 }));
  }, [filled, fill]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleX: fill.get() }],
  }));

  return (
    <View className="bg-foreground/20 h-1 flex-1 overflow-hidden rounded-sm">
      <Animated.View
        className="bg-foreground h-full"
        style={[{ transformOrigin: "left" }, style]}
      />
    </View>
  );
}

export function ItemisedStory({ group }: { group: GroupWithAccess }) {
  const t = useTranslations();
  const close = useCloseScreen();
  const people = {
    meId: group.thisGroupMember.id,
    person: personLookup(group.groupMembers, group.thisGroupMember.id, t),
  };
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<
    Partial<Record<ItemisedQuestion, number>>
  >({});
  const finished = useRef(false);
  const changedAt = useRef(0);
  const { data, isPending } = useQuery(itemisedOptions(group.id));
  const reportUse = useMutation(
    trpc.itemised.reportUse.mutationOptions({ meta: usageEvent }),
  );
  const itemised = data?.success ? data.data : null;
  const shown = itemised ? slidesOf(itemised) : null;
  const slides = shown ?? [];
  const current = Math.min(index, slides.length - 1);
  const slide = slides[current];
  const question = slide ? guessQuestionOf[slide] : undefined;
  const unguessed =
    itemised !== null &&
    question !== undefined &&
    yourGuess(itemised, question, people.meId) === undefined;
  const nothingToShow = !isPending && shown === null;
  const closeEmpty = useEffectEvent(close);

  useEffect(() => {
    if (nothingToShow) closeEmpty();
  }, [nothingToShow]);

  const settled = () => Date.now() - changedAt.current >= SLIDE_TAP_GUARD_MS;
  const go = (to: number) => {
    const target = Math.min(Math.max(0, to), slides.length - 1);
    if (slides[target] === "receipt" && !finished.current) {
      finished.current = true;
      reportUse.mutate({ groupId: group.id, action: "finished" });
    }
    changedAt.current = Date.now();
    setIndex(target);
  };
  const next = () => go(current + 1);
  const tap = (pageX: number) => {
    if (settled()) go(pageX < width / 3 ? current - 1 : current + 1);
  };

  const content = () => {
    if (!itemised || !slide) return null;
    if (question)
      return (
        <GuessSlide
          groupId={group.id}
          itemised={itemised}
          question={question}
          position={guessPosition(slides, slide)}
          people={people}
          attempted={attempts[question]}
          settled={settled}
          onLockIn={(value) => {
            setAttempts({ ...attempts, [question]: value });
            next();
          }}
          next={next}
        />
      );
    switch (slide) {
      case "cover":
        return (
          <CoverSlide groupName={group.name} year={itemised.year} next={next} />
        );
      case "items":
        return <ItemsSlide itemised={itemised} people={people} />;
      case "anthem":
        return <AnthemSlide itemised={itemised} />;
      case "type":
        return <TypeSlide itemised={itemised} />;
      case "wait":
        return <WaitSlide itemised={itemised} />;
      case "money":
        return <MoneySlide itemised={itemised} people={people} />;
      case "chores":
        return <ChoresSlide itemised={itemised} people={people} />;
      case "bookends":
        return <BookendsSlide itemised={itemised} />;
      case "receipt":
        return (
          <ReceiptSlide group={group} itemised={itemised} slides={slides} />
        );
      default:
        return null;
    }
  };

  return (
    <View className="bg-background flex-1 overflow-hidden">
      {slide === "cover" && <CoverCat />}
      <SafeAreaView edges={["top", "bottom"]}>
        <View className="px-5">
          {slide && (
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={t("itemised.progress", {
                current: current + 1,
                total: slides.length,
              })}
              accessibilityActions={[
                { name: "increment", label: t("itemised.next") },
                { name: "decrement", label: t("itemised.back") },
              ]}
              onAccessibilityAction={({ nativeEvent }) => {
                if (nativeEvent.actionName === "decrement") go(current - 1);
                else if (!unguessed) go(current + 1);
              }}
              className="mb-3 flex-row gap-1"
            >
              {slides.map((name, position) => (
                <ProgressBar key={name} filled={position <= current} />
              ))}
            </View>
          )}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Icon name="flatsby" size={18} color="muted-foreground" />
              <Text className="text-muted-foreground text-xs">Flatsby</Text>
            </View>
            <Pressable
              testID="itemised-close"
              accessibilityRole="button"
              accessibilityLabel={t("itemised.close")}
              hitSlop={12}
              onPress={close}
            >
              <Icon name="x" size={20} color="muted-foreground" />
            </Pressable>
          </View>
        </View>
        {slide ? (
          <Pressable
            testID="itemised-story"
            accessible={false}
            disabled={question !== undefined}
            onPress={({ nativeEvent }) => tap(nativeEvent.pageX)}
            className="flex-1"
          >
            <Animated.View
              key={slide}
              entering={FadeIn.duration(250)}
              className="flex-1 px-6 pt-6 pb-4"
            >
              {content()}
            </Animated.View>
          </Pressable>
        ) : (
          <View className="flex-1 items-center justify-center">
            {isPending && <ActivityIndicator />}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
