"use client";

import type { ComponentProps } from "react";
import { useRef, useState } from "react";
import { useLocale } from "next-intl";

import { Input } from "@flatsby/ui/input";
import {
  centsToDecimal,
  MAX_CENTS,
  moneyText,
  moneyTextToCents,
} from "@flatsby/validators/expenses/conversion";

interface CurrencyInputProps extends Omit<
  ComponentProps<typeof Input>,
  | "value"
  | "onChange"
  | "min"
  | "max"
  | "onFocus"
  | "onClick"
  | "onBlur"
  | "onKeyDown"
> {
  value: number;
  onChange: (cents: number) => void;
  max?: number;
  onEnter?: () => void;
}

export function CurrencyInput({
  value,
  onChange,
  max = MAX_CENTS,
  onEnter,
  placeholder = "0.00",
  ...inputProps
}: CurrencyInputProps) {
  const decimalMark = useLocale() === "de" ? "," : ".";
  const shown = (money: string) => money.replace(".", decimalMark);
  const [typed, setTyped] = useState<string>();
  const justFocused = useRef(false);
  const text =
    typed ?? (value === 0 ? "" : shown(centsToDecimal(value).toFixed(2)));

  const type = (input: string) => {
    const next = moneyText(
      input === "+" ? `${text}+` : input,
      decimalMark,
      max,
    );
    const cents = moneyTextToCents(next, decimalMark);
    setTyped(cents > max ? shown(centsToDecimal(max).toFixed(2)) : next);
    onChange(Math.min(cents, max));
  };

  return (
    <Input
      type="text"
      inputMode="decimal"
      {...inputProps}
      placeholder={shown(placeholder)}
      value={text}
      onChange={(event) => type(event.target.value)}
      onFocus={({ currentTarget }) => {
        setTyped(text);
        currentTarget.select();
        justFocused.current = true;
      }}
      onClick={({ currentTarget }) => {
        if (justFocused.current) currentTarget.select();
        justFocused.current = false;
      }}
      onBlur={() => setTyped(undefined)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || !onEnter) return;
        event.preventDefault();
        onEnter();
      }}
    />
  );
}
