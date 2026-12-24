import type { BottomSheetProps } from "@expo/ui/community/bottom-sheet";
import type { RefObject } from "react";
import { useRef } from "react";
import { Platform } from "react-native";
import { BottomSheetModal } from "@expo/ui/community/bottom-sheet";

import { useThemeColors } from "~/lib/utils";

export function SheetModal(props: BottomSheetProps) {
  const { getColor } = useThemeColors();

  return (
    <BottomSheetModal
      enablePanDownToClose
      backgroundStyle={
        Platform.OS === "android"
          ? { backgroundColor: getColor("background") }
          : undefined
      }
      {...props}
    />
  );
}

export function useCloseThen(sheet: RefObject<BottomSheetModal | null>) {
  const pending = useRef<(() => void) | null>(null);

  return {
    closeThen: (run: () => void) => {
      pending.current = run;
      sheet.current?.dismiss();
    },
    runPending: () => {
      const run = pending.current;
      pending.current = null;
      run?.();
    },
  };
}
