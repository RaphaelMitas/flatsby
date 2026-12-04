import { useEffect, useState } from "react";

import { easeOutQuint, MOTION } from "./itemised";

const FRAME_MS = 16;

export function useCountUp(target: number, delay: number, reduced: boolean) {
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }
    const start = Date.now() + delay;
    const timer = setInterval(() => {
      const progress = Math.min(
        1,
        Math.max(0, (Date.now() - start) / MOTION.countUp),
      );
      setValue(Math.round(target * easeOutQuint(progress)));
      if (progress === 1) clearInterval(timer);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [target, delay, reduced]);
  return value;
}
