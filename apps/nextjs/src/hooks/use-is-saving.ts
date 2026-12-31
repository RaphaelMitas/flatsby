import { useIsMutating } from "@tanstack/react-query";

export const savesNothing = { savesNothing: true };

export const useIsSaving = () =>
  useIsMutating({ predicate: ({ meta }) => !meta?.savesNothing }) > 0;
