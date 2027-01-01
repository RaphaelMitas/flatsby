import type { ComponentProps } from "react";
import { useIsMutating } from "@tanstack/react-query";

import { Button } from "@flatsby/ui/button";

import { useTRPC } from "~/trpc/react";

export function SettleButton(props: ComponentProps<typeof Button>) {
  const trpc = useTRPC();
  const isSaving = useIsMutating({
    mutationKey: trpc.expense.createExpense.mutationKey(),
  });
  return <Button {...props} disabled={isSaving > 0} />;
}
