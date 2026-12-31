import { z } from "zod/v4";

import { msg } from "@flatsby/i18n/message-key";

import { expenseSubcategoryKeySchema } from "./categories";
import { receiptFieldSchema } from "./receipt-scan";
import {
  CURRENCY_CODES,
  MAX_EXPENSE_DESCRIPTION_LENGTH,
  MAX_SHARES,
  SPLIT_METHODS,
} from "./types";
import { validateSplits } from "./validation";

export const expenseSplitSchema = z
  .object({
    groupMemberId: z.number(),
    amountInCents: z.number().int(),
    percentage: z.number().int().min(0).max(10000).nullable(),
    shares: z.number().int().min(0).max(MAX_SHARES).nullish(),
    ownAmountInCents: z.number().int().min(0).optional(),
  })
  .refine(
    (split) =>
      (split.ownAmountInCents ?? 0) <= Math.max(split.amountInCents, 0),
    msg("expenses.validation.splitAmountsInvalid"),
  );

export const splitMethodSchema = z.enum(SPLIT_METHODS);

export const currencyCodeSchema = z.enum(CURRENCY_CODES);

const amountInCentsSchema = z
  .number()
  .int()
  .min(1, msg("expenses.validation.amountPositive"));

export const expenseSchema = z.object({
  paidByGroupMemberId: z
    .number()
    .min(1, msg("expenses.validation.selectPayer")),
  amountInCents: amountInCentsSchema,
  currency: currencyCodeSchema,
  convertedAmountInCents: amountInCentsSchema.nullish(),
  convertedCurrency: currencyCodeSchema.nullish(),
  description: z.string().max(MAX_EXPENSE_DESCRIPTION_LENGTH),
  subcategory: expenseSubcategoryKeySchema.optional(),
  expenseDate: z.date(),
  splits: z
    .array(expenseSplitSchema)
    .min(1, msg("expenses.validation.atLeastOnePerson")),
  splitMethod: splitMethodSchema,
});
function isCompleteConversion({
  currency,
  convertedAmountInCents,
  convertedCurrency,
}: Partial<
  Pick<
    z.infer<typeof expenseSchema>,
    "currency" | "convertedAmountInCents" | "convertedCurrency"
  >
>) {
  if ((convertedAmountInCents == null) !== (convertedCurrency == null)) {
    return false;
  }
  return convertedCurrency == null || convertedCurrency !== currency;
}

const completeConversion = {
  message: msg("expenses.validation.convertedAmountRequired"),
  path: ["convertedAmountInCents"],
};

export const expenseSchemaWithValidateSplits = expenseSchema
  .refine(
    (data) => {
      const validation = validateSplits({
        splits: data.splits,
        totalAmountCents: data.amountInCents,
        method: data.splitMethod,
      });
      return validation.isValid;
    },
    {
      message: msg("expenses.validation.splitAmountsInvalid"),
      path: ["splits"],
    },
  )
  .refine(isCompleteConversion, completeConversion);

export type ExpenseValues = z.infer<typeof expenseSchemaWithValidateSplits>;

export const createExpenseSchema = expenseSchemaWithValidateSplits.safeExtend({
  groupId: z.number(),
  receipt: z
    .object({
      filled: z.array(receiptFieldSchema).max(4),
      edited: z.array(receiptFieldSchema).max(4),
    })
    .optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = expenseSchema
  .partial()
  .refine(
    (data) => {
      if (!data.splits) {
        return true;
      }
      if (data.amountInCents === undefined || data.splitMethod === undefined) {
        return true;
      }
      const validation = validateSplits({
        splits: data.splits,
        totalAmountCents: data.amountInCents,
        method: data.splitMethod,
      });
      return validation.isValid;
    },
    {
      message: msg("expenses.validation.splitAmountsInvalid"),
      path: ["splits"],
    },
  )
  .refine(isCompleteConversion, completeConversion)
  .safeExtend({
    expenseId: z.number(),
    seen: z
      .object({
        amountInCents: z.number(),
        currency: z.string(),
        convertedAmountInCents: z.number().nullish(),
        splitMethod: z.string(),
        splits: z.array(
          z.object({
            groupMemberId: z.number(),
            amountInCents: z.number(),
            ownAmountInCents: z.number().optional(),
          }),
        ),
      })
      .optional(),
  });

export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;

export const deleteExpenseSchema = z.object({
  expenseId: updateExpenseSchema.shape.expenseId,
});

export const settlementFormSchema = z
  .object({
    amountInCents: z.number().min(1, msg("expenses.validation.amountPositive")),
    fromGroupMemberId: z
      .number()
      .min(1, msg("expenses.validation.selectSender")),
    toGroupMemberId: z
      .number()
      .min(1, msg("expenses.validation.selectRecipient")),
    currency: currencyCodeSchema,
  })
  .refine((values) => values.fromGroupMemberId !== values.toGroupMemberId, {
    path: ["toGroupMemberId"],
    message: msg("expenses.validation.pickTwoPeople"),
  });

export type SettlementFormValues = z.infer<typeof settlementFormSchema>;

export const getPairActivityInputSchema = z.object({
  groupId: z.number(),
  groupMemberIds: z
    .tuple([z.number(), z.number()])
    .refine(([a, b]) => a !== b, msg("expenses.validation.pickTwoMembers")),
  cursor: z.object({ date: z.date(), id: z.number() }).optional(),
});

export const pairActivityItemSchema = z.object({
  id: z.number(),
  description: z.string(),
  expenseDate: z.date(),
  currency: z.string(),
  paidByGroupMemberId: z.number(),
  amountInCents: z.number().int(),
  pairAmountInCents: z.number().int(),
  isSettlement: z.boolean(),
});

export type PairActivityItem = z.infer<typeof pairActivityItemSchema>;

export const pairActivitySchema = z.object({
  items: z.array(pairActivityItemSchema),
  nextCursor: z.object({ date: z.date(), id: z.number() }).optional(),
});
