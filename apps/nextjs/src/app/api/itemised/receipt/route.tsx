import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import { getLocale, getTranslations } from "next-intl/server";

import {
  itemisedInputSchema,
  receiptLines,
  slidesOf,
} from "@flatsby/validators/itemised";

import {
  receiptBars,
  receiptPeriod,
  receiptSite,
} from "~/app/(app)/home/itemised/receipt";
import { getSession } from "~/auth/server";
import { caller } from "~/trpc/server";

const noStore = { "Cache-Control": "private, no-store" };

const font = (weight: string) =>
  readFile(join(process.cwd(), `assets/GeistMono-${weight}.ttf`));
const [regular, bold] = await Promise.all([font("Regular"), font("Bold")]);

const FONT = "GeistMono";
const INK = "#0c0a09";
const PAPER = "#fafaf9";

const center = {
  display: "flex",
  justifyContent: "center",
  textAlign: "center",
} satisfies CSSProperties;

const dash = {
  display: "flex",
  borderTop: "3px dashed #a8a29e",
  margin: "20px 0",
} satisfies CSSProperties;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const input = itemisedInputSchema.safeParse({
    groupId: Number(params.get("groupId")),
    timeZone: params.get("timeZone"),
  });
  if (!input.success)
    return new Response(null, { status: 404, headers: noStore });
  if (!(await getSession()))
    return new Response(null, { status: 401, headers: noStore });

  const [result, group] = await Promise.all([
    caller.itemised.get(input.data),
    caller.group.getGroup({ id: input.data.groupId }),
  ]);
  const itemised = result.success ? result.data : null;
  const slides = itemised && slidesOf(itemised);
  if (!itemised || !slides || !group.success)
    return new Response(null, { status: 404, headers: noStore });

  const t = await getTranslations();
  const locale = await getLocale();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#09090b",
        color: "#fafafa",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 64,
          fontWeight: 700,
          letterSpacing: -2,
          marginBottom: 72,
        }}
      >
        {t("itemised.title", { year: String(itemised.year) })}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 840,
          padding: "56px 60px 64px",
          background: PAPER,
          color: INK,
          fontSize: 30,
          lineHeight: 1.45,
          textTransform: "uppercase",
          boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div
          style={{ ...center, fontSize: 44, fontWeight: 700, letterSpacing: 6 }}
        >
          Flatsby
        </div>
        <div style={{ ...center, wordBreak: "break-word" }}>
          {`${group.data.name} · ${t("itemised.receipt.people", { count: group.data.groupMembers.length })}`}
        </div>
        <div style={center}>
          {`${t("itemised.receipt.title")} ${receiptPeriod(itemised, locale)}`}
        </div>
        <div style={dash} />
        {receiptLines(itemised, slides, t, locale).map((line) => (
          <div
            key={`${line.label}-${line.value}`}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 24,
              paddingLeft: line.indent ? 40 : 0,
              marginTop: line.total ? 20 : 0,
              paddingTop: line.total ? 20 : 0,
              borderTop: line.total ? "3px dashed #a8a29e" : "none",
              fontSize: line.total ? 36 : 30,
              fontWeight: line.total ? 700 : 400,
            }}
          >
            <div style={{ display: "flex", flex: 1, wordBreak: "break-word" }}>
              {line.label}
            </div>
            <div style={{ display: "flex", flexShrink: 0 }}>{line.value}</div>
          </div>
        ))}
        <div style={dash} />
        <div style={{ display: "flex", height: 72, margin: "8px 16px 16px" }}>
          {receiptBars(itemised).flatMap(({ key, bar, gap }) => [
            <div
              key={`bar-${key}`}
              style={{ display: "flex", flexGrow: bar, background: INK }}
            />,
            <div
              key={`gap-${key}`}
              style={{ display: "flex", flexGrow: gap }}
            />,
          ])}
        </div>
        <div style={center}>{t("itemised.receipt.thanks")}</div>
        <div style={{ ...center, textTransform: "none" }}>{receiptSite}</div>
      </div>
    </div>,
    {
      width: 1080,
      height: 1920,
      headers: noStore,
      fonts: [
        { name: FONT, data: regular, weight: 400, style: "normal" },
        { name: FONT, data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
