import type { GroupWithAccess } from "@flatsby/api";
import type {
  Itemised,
  ItemisedSlide,
  ReceiptLine,
} from "@flatsby/validators/itemised";
import type { ReactNode } from "react";
import { Alert, Platform, Share, Text, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { Path, Svg } from "react-native-svg";
import { File, Paths } from "expo-file-system";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "use-intl";

import { deviceTimeZone } from "@flatsby/validators/calendar";
import {
  RECEIPT_SITE,
  receiptBars,
  receiptHeading,
  receiptLines,
  receiptPath,
  receiptText,
} from "@flatsby/validators/itemised";

import { Button } from "~/lib/ui/button";
import FlatsbyCat from "~/lib/ui/custom/icons/FlatsbyCat";
import { useTheme } from "~/lib/ui/theme";
import { cn } from "~/lib/utils";
import { apiHeaders, trpc } from "~/utils/api";
import { getBaseUrl } from "~/utils/base-url";
import { usageEvent } from "~/utils/useRefetchStaleOnFocus";

const TEETH = 24;
const TOOTH = 12;
const ZIGZAG = `M0 0 ${Array.from(
  { length: TEETH },
  (_, tooth) => `L${tooth * TOOTH + TOOTH / 2} 8 L${(tooth + 1) * TOOTH} 0`,
).join(" ")} Z`;

async function shareReceipt(groupId: number, text: string) {
  if (Platform.OS === "android") return Share.share({ message: text });
  const file = await File.downloadFileAsync(
    `${getBaseUrl()}${receiptPath({ groupId, timeZone: deviceTimeZone() })}`,
    new File(Paths.cache, `itemised-${groupId}.png`),
    { headers: Object.fromEntries(await apiHeaders()), idempotent: true },
  );
  return Share.share({ url: file.uri });
}

const MONO = "text-background font-mono text-xs uppercase";

function Mono({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Text numberOfLines={1} className={cn(MONO, className)}>
      {children}
    </Text>
  );
}

function Dashes() {
  return (
    <Text
      numberOfLines={1}
      ellipsizeMode="clip"
      className="text-muted-foreground my-1.5 font-mono text-xs"
    >
      {"- ".repeat(40)}
    </Text>
  );
}

function Line({ label, value, indent, total }: ReceiptLine) {
  return (
    <View className="flex-row justify-between gap-2">
      <Mono
        className={cn("flex-1", indent && "pl-4", total && "text-sm font-bold")}
      >
        {label}
      </Mono>
      <Mono className={cn(total && "text-sm font-bold")}>{value}</Mono>
    </View>
  );
}

function Barcode({ itemised }: { itemised: Itemised }) {
  return (
    <View className="mx-1.5 mt-2 mb-1 h-7 flex-row">
      {receiptBars(itemised).map(({ key, bar, gap }) => (
        <View key={key} className="flex-row" style={{ flex: bar + gap }}>
          <View className="bg-background" style={{ flex: bar }} />
          <View style={{ flex: gap }} />
        </View>
      ))}
    </View>
  );
}

export function ReceiptSlide({
  group,
  itemised,
  slides,
}: {
  group: GroupWithAccess;
  itemised: Itemised;
  slides: ItemisedSlide[];
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { tokens } = useTheme();
  const lines = receiptLines(itemised, slides, t, locale);
  const people = t("itemised.receipt.people", {
    count: group.groupMembers.filter(({ isActive }) => isActive).length,
  });
  const heading = receiptHeading(itemised, t, locale);
  const reportUse = useMutation(
    trpc.itemised.reportUse.mutationOptions({ meta: usageEvent }),
  );
  const share = useMutation({
    mutationFn: () =>
      shareReceipt(
        group.id,
        receiptText(
          [group.name, heading].join("\n"),
          lines,
          [t("itemised.receipt.thanks"), RECEIPT_SITE].join("\n"),
        ),
      ),
    onSuccess: ({ action }) => {
      if (Platform.OS === "ios" && action === Share.sharedAction)
        reportUse.mutate({ groupId: group.id, action: "shared" });
    },
    onError: () =>
      Alert.alert(t("common.error"), t("itemised.receipt.shareFailed")),
  });

  return (
    <View className="flex-1">
      <Animated.View entering={FadeInUp.duration(500)}>
        <View className="bg-foreground px-4 pt-3.5 pb-4">
          <View className="items-center">
            <FlatsbyCat
              size={34}
              color={tokens.background}
              detail={tokens.foreground}
            />
          </View>
          <Text
            className={cn(
              MONO,
              "text-center text-sm font-bold tracking-widest",
            )}
          >
            Flatsby
          </Text>
          <Mono className="text-center">
            {[group.name, people].join(" · ")}
          </Mono>
          <Mono className="text-center">{heading}</Mono>
          <Dashes />
          {lines
            .filter(({ total }) => !total)
            .map((line) => (
              <Line key={`${line.label}-${line.value}`} {...line} />
            ))}
          <Dashes />
          {lines
            .filter(({ total }) => total)
            .map((line) => (
              <Line key={`${line.label}-${line.value}`} {...line} />
            ))}
          <Dashes />
          <Barcode itemised={itemised} />
          <Mono className="text-center">{t("itemised.receipt.thanks")}</Mono>
          <Text className={cn(MONO, "text-center normal-case")}>
            {RECEIPT_SITE}
          </Text>
        </View>
        <Svg
          width="100%"
          height={8}
          viewBox={`0 0 ${TEETH * TOOTH} 8`}
          preserveAspectRatio="none"
        >
          <Path d={ZIGZAG} fill={tokens.foreground} />
        </Svg>
      </Animated.View>
      <View className="flex-1" />
      <Button
        testID="itemised-share"
        title={t("itemised.receipt.share")}
        icon={share.isPending ? "loader" : "share"}
        disabled={share.isPending}
        onPress={() => share.mutate()}
        className="h-12 rounded-xl"
        textClassName="font-semibold"
      />
    </View>
  );
}
