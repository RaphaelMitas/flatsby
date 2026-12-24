import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

import { env } from "@flatsby/auth/env";

import type { AppRouter } from "./root";
import { appRouter } from "./root";
import { createTRPCContext } from "./trpc";
import { blobAvatarStore, e2eAvatarStore } from "./utils/avatar";
import { e2eReceiptScanner, scanReceipt } from "./utils/receipt-scan";

type RouterInputs = inferRouterInputs<AppRouter>;

type RouterOutputs = inferRouterOutputs<AppRouter>;

export { createTRPCContext, appRouter };
export type { AppRouter, RouterInputs, RouterOutputs };

export { captureError } from "./lib/posthog";

export type { ApiResult, ApiErrorResult } from "./errors";

export const contextServices = env.E2E_TESTING
  ? { scanReceipt: e2eReceiptScanner, avatarStore: e2eAvatarStore }
  : { scanReceipt, avatarStore: blobAvatarStore };

export type {
  ExpenseWithSplitsAndMembers,
  GroupMemberWithUserInfo,
  GroupWithAccess,
  GroupWithMemberCount,
  ShoppingListInfiniteData,
  ShoppingListSummary,
} from "./types";
