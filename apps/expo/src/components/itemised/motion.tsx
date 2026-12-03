import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { MOTION } from "@flatsby/validators/itemised";
import { useCountUp } from "@flatsby/validators/useCountUp";

export const EASE = Easing.bezier(...MOTION.easing);

export const after = (order: number) => order * MOTION.stagger;

export const COUNTED = after(1) + MOTION.countUp;

export const eased = (to: number, duration: number, delay = 0) =>
  withDelay(delay, withTiming(to, { duration, easing: EASE }));

export const pulse = (peak: number, duration: number, delay = 0) =>
  withDelay(
    delay,
    withSequence(
      withTiming(peak, { duration: duration / 2, easing: EASE }),
      withTiming(1, { duration: duration / 2, easing: EASE }),
    ),
  );

export function useEntrance(delay: number, duration: number) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (!reduced) progress.set(eased(1, duration, delay));
  }, [delay, duration, progress, reduced]);

  return progress;
}

interface MotionProps {
  delay: number;
  duration?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export function Rise({
  delay,
  duration = MOTION.enter,
  from = MOTION.rise,
  className,
  style,
  children,
}: MotionProps & { from?: number }) {
  const progress = useEntrance(delay, duration);
  const motion = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * from }],
  }));

  return (
    <Animated.View className={className} style={[style, motion]}>
      {children}
    </Animated.View>
  );
}

export function Pop({
  delay,
  duration = MOTION.enter,
  from = 0.6,
  className,
  style,
  children,
}: MotionProps & { from?: number }) {
  const progress = useEntrance(delay, duration);
  const motion = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: from + (1 - from) * progress.get() }],
  }));

  return (
    <Animated.View className={className} style={[style, motion]}>
      {children}
    </Animated.View>
  );
}

export function Grow({
  delay,
  duration = MOTION.grow,
  className,
  style,
}: Omit<MotionProps, "children">) {
  const progress = useEntrance(delay, duration);
  const motion = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }));

  return (
    <Animated.View
      className={className}
      style={[style, { transformOrigin: "left" }, motion]}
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
  const reduced = useReducedMotion();
  return children(useCountUp(target, delay, reduced));
}
