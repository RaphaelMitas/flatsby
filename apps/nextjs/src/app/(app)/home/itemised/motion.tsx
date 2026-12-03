"use client";

import type { CSSProperties, ReactNode } from "react";
import { useSyncExternalStore } from "react";

import { cn } from "@flatsby/ui";
import { MOTION } from "@flatsby/validators/itemised";
import { useCountUp } from "@flatsby/validators/useCountUp";

import "./motion.css";

export const EASE = `cubic-bezier(${MOTION.easing.join(", ")})`;

export const after = (order: number) => order * MOTION.stagger;

export const COUNTED = after(1) + MOTION.countUp;

type Keyframes =
  "rise" | "drop" | "fade" | "pop" | "grow" | "peek" | "print" | "pulse";

export const play = (
  keyframes: Keyframes,
  delay: number,
  duration: number = MOTION.enter,
) => `itemised-${keyframes} ${duration}ms ${EASE} ${delay}ms both`;

type MotionStyle = CSSProperties & Record<`--${string}`, string | number>;

export const motion = (
  keyframes: Keyframes,
  delay: number,
  duration?: number,
): MotionStyle => ({ animation: play(keyframes, delay, duration) });

export const pulse = (
  peak: number,
  delay: number,
  duration: number,
): MotionStyle => ({
  animation: play("pulse", delay, duration),
  "--itemised-peak": peak,
});

const popFrom = (
  from: number,
  delay: number,
  duration?: number,
): MotionStyle => ({
  ...motion("pop", delay, duration),
  "--itemised-from": from,
});

export const together = (
  first: MotionStyle,
  second: MotionStyle,
): MotionStyle => ({
  ...first,
  ...second,
  animation: `${first.animation}, ${second.animation}`,
});

export const storyMotion: MotionStyle = {
  "--itemised-rise": `${MOTION.rise}px`,
};

const REDUCED = "(prefers-reduced-motion: reduce)";

const onReducedChange = (notify: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export const useReducedMotion = () =>
  useSyncExternalStore(
    onReducedChange,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );

interface MotionProps {
  delay: number;
  duration?: number;
  className?: string;
  children?: ReactNode;
}

export function Rise({ delay, duration, className, children }: MotionProps) {
  return (
    <div className={className} style={motion("rise", delay, duration)}>
      {children}
    </div>
  );
}

export function Pop({
  delay,
  duration,
  from = 0.6,
  className,
  children,
}: MotionProps & { from?: number }) {
  return (
    <span
      className={cn("inline-block", className)}
      style={popFrom(from, delay, duration)}
    >
      {children}
    </span>
  );
}

export function Grow({
  delay,
  duration = MOTION.grow,
  className,
  style,
}: Omit<MotionProps, "children"> & { style?: CSSProperties }) {
  return (
    <span
      className={cn("block origin-left", className)}
      style={{ ...style, ...motion("grow", delay, duration) }}
    />
  );
}

export function CountUp({
  target,
  delay,
  children,
}: {
  target: number;
  delay: number;
  children: (value: number) => ReactNode;
}) {
  return children(useCountUp(target, delay, useReducedMotion()));
}
