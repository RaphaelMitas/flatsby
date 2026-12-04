"use client";

import type { Itemised, ItemisedSlide } from "@flatsby/validators/itemised";
import type { CSSProperties } from "react";
import { Fragment } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Share2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@flatsby/ui";
import FlatsbyCat from "@flatsby/ui/custom/icons/FlatsbyCat";
import { toast } from "@flatsby/ui/toast";
import {
  itemisedInput,
  MOTION,
  RECEIPT_SITE,
  receiptBars,
  receiptFileName,
  receiptHeading,
  receiptLines,
  receiptPath,
} from "@flatsby/validators/itemised";

import type { Story } from "./StoryParts";
import { motion, Rise } from "./motion";
import { Spacer, StoryButton } from "./StoryParts";
import { useReportItemisedUse } from "./useItemised";

const paperTheme = {
  colorScheme: "light",
  "--cat-detail": "var(--color-stone-50)",
} satisfies CSSProperties & Record<`--${string}`, string>;

async function fetchReceipt(groupId: number, year: number) {
  const response = await fetch(receiptPath(itemisedInput(groupId)));
  if (!response.ok) throw new Error(`receipt ${response.status}`);
  return new File([await response.blob()], receiptFileName(year), {
    type: "image/png",
  });
}

const REVOKE_AFTER_MS = 60_000;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
}

const isCancel = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

function Dash() {
  return <div className="my-2 border-t border-dashed border-stone-400" />;
}

export function ReceiptSlide({
  story,
  itemised,
  slides,
}: {
  story: Story;
  itemised: Itemised;
  slides: ItemisedSlide[];
}) {
  const t = useTranslations();
  const locale = useLocale();
  const reportUse = useReportItemisedUse(story.groupId);
  const receipt = useQuery({
    queryKey: ["itemisedReceipt", story.groupId, itemised.year],
    queryFn: () => fetchReceipt(story.groupId, itemised.year),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const withFile = (use: (file: File) => Promise<void> | void) => async () => {
    if (!receipt.data) {
      toast.error(t("itemised.receipt.shareFailed"));
      return;
    }
    try {
      await use(receipt.data);
    } catch (error) {
      if (!isCancel(error)) toast.error(t("itemised.receipt.shareFailed"));
    }
  };

  const share = withFile(async (file) => {
    if (!navigator.canShare?.({ files: [file] })) {
      download(file);
      return;
    }
    await navigator.share({ files: [file] });
    reportUse("shared");
  });

  return (
    <>
      <div className="-mx-6 overflow-hidden px-6 pb-8">
        <div
          className="relative bg-stone-50 px-4 pt-4 pb-5 font-mono text-xs leading-relaxed text-stone-950 shadow-2xl"
          style={{ ...paperTheme, ...motion("print", 0, MOTION.print) }}
        >
          <FlatsbyCat animate={false} className="mx-auto h-8 text-stone-950" />
          <p className="mt-1 text-center text-sm font-bold tracking-widest uppercase">
            Flatsby
          </p>
          <p className="text-center uppercase">{story.subtitle}</p>
          <p className="text-center uppercase">
            {receiptHeading(itemised, t, locale)}
          </p>
          <Dash />
          {receiptLines(itemised, slides, t, locale).map((line) => (
            <Fragment key={`${line.label}-${line.value}`}>
              {line.total && <Dash />}
              <p
                className={cn(
                  "flex justify-between gap-2 uppercase",
                  line.indent && "pl-4",
                  line.total && "text-sm font-bold",
                )}
              >
                <span className="truncate">{line.label}</span>
                <span className="shrink-0">{line.value}</span>
              </p>
            </Fragment>
          ))}
          <Dash />
          <div className="mx-1.5 mt-2 mb-1 flex h-7">
            {receiptBars(itemised).map(({ key, bar, gap }) => (
              <Fragment key={key}>
                <span className="bg-stone-950" style={{ flexGrow: bar }} />
                <span style={{ flexGrow: gap }} />
              </Fragment>
            ))}
          </div>
          <p className="text-center uppercase">
            {t("itemised.receipt.thanks")}
          </p>
          <p className="text-center">{RECEIPT_SITE}</p>
          <svg
            aria-hidden="true"
            className="absolute inset-x-0 -bottom-2 h-2 w-full text-stone-50"
          >
            <pattern
              id="receipt-edge"
              width="12"
              height="8"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 0h12L6 8z" fill="currentColor" />
            </pattern>
            <rect width="100%" height="8" fill="url(#receipt-edge)" />
          </svg>
        </div>
      </div>
      <Spacer />
      <Rise delay={MOTION.print} className="grid grid-cols-2 gap-2.5">
        <StoryButton disabled={receipt.isPending} onClick={share}>
          <Share2 className="size-4" />
          {t("itemised.receipt.share")}
        </StoryButton>
        <StoryButton
          variant="dark"
          disabled={receipt.isPending}
          onClick={withFile(download)}
        >
          <Download className="size-4" />
          {t("itemised.receipt.save")}
        </StoryButton>
      </Rise>
    </>
  );
}
