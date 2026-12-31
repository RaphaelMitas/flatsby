"use client";

import type {
  ExpenseWithSplitsAndMembers,
  GroupWithAccess,
} from "@flatsby/api";
import type { ExpenseValues } from "@flatsby/validators/expenses/schemas";
import type {
  CurrencyCode,
  ExpenseSplit,
} from "@flatsby/validators/expenses/types";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";

import { restoreSnapshot, resultMutation } from "@flatsby/api/resultMutation";
import { toast } from "@flatsby/ui/toast";
import { isExchangeRateFinal } from "@flatsby/validators/expenses/conversion";
import { emptySplit } from "@flatsby/validators/expenses/distribution";
import {
  editableSplitMethod,
  expenseFormSchema,
  splitState,
} from "@flatsby/validators/expenses/split-editing";
import { isCurrencyCode } from "@flatsby/validators/expenses/types";
import { useExpenseConversion } from "@flatsby/validators/expenses/useExpenseConversion";
import { useReceiptScan } from "@flatsby/validators/expenses/useReceiptScan";
import { meFirst } from "@flatsby/validators/group";

import { useCategories } from "~/hooks/use-categories";
import { useTRPC } from "~/trpc/react";
import { useExpenseInvalidation } from "./useExpenseInvalidation";

interface UseExpenseFormProps {
  group: GroupWithAccess;
  expense?: ExpenseWithSplitsAndMembers;
  onClose: () => void;
  onSuccess?: (expenseId: number) => void;
  closeOnSubmit?: boolean;
}

function useExchangeRate(
  input: { from: CurrencyCode; to: CurrencyCode; day: string },
  enabled: boolean,
) {
  const trpc = useTRPC();
  return useQuery(
    trpc.expense.getExchangeRate.queryOptions(input, {
      enabled,
      staleTime: (query) =>
        isExchangeRateFinal(input.day, query.state.dataUpdatedAt)
          ? Infinity
          : 0,
    }),
  );
}

export function useExpenseForm({
  group,
  expense,
  onClose,
  onSuccess,
  closeOnSubmit,
}: UseExpenseFormProps) {
  const trpc = useTRPC();
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { groupOf } = useCategories("expense");
  const [view, setView] = useState<"details" | "split">("details");
  const equalSplits = useState<ExpenseSplit[]>([]);
  const [opened] = useState(expense);

  const isEditMode = !!expense;

  const { cancelLists, patchLists, invalidateAll } = useExpenseInvalidation(
    group.id,
  );

  const expenseQueryKey = expense
    ? trpc.expense.getExpense.queryKey({
        expenseId: expense.id,
      })
    : undefined;

  const form = useForm<ExpenseValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      paidByGroupMemberId:
        expense?.paidByGroupMemberId ?? group.thisGroupMember.id,
      amountInCents: expense?.amountInCents ?? 0,
      currency:
        expense && isCurrencyCode(expense.currency)
          ? expense.currency
          : group.currency,
      description: expense?.description ?? "",
      subcategory: expense?.subcategory,
      expenseDate: expense?.expenseDate
        ? new Date(expense.expenseDate)
        : new Date(),
      splitMethod: editableSplitMethod(
        expense?.splitMethod,
        expense?.expenseSplits,
      ),
      splits:
        expense?.expenseSplits.map((split) => ({
          groupMemberId: split.groupMemberId,
          amountInCents: split.amountInCents,
          percentage: split.percentage,
          shares: split.shares,
          ownAmountInCents: split.ownAmountInCents,
        })) ?? group.groupMembers.map((member) => emptySplit(member.id)),
    },
  });

  const splitMethod = editableSplitMethod(
    useWatch({ control: form.control, name: "splitMethod" }),
  );
  const amountInCents = useWatch({
    control: form.control,
    name: "amountInCents",
  });
  const currency = useWatch({ control: form.control, name: "currency" });
  const storedSplits = useWatch({ control: form.control, name: "splits" });
  const split = splitState({
    method: splitMethod,
    splits: storedSplits,
    totalAmountCents: amountInCents,
    currency,
    locale,
  });
  const expenseDate = useWatch({ control: form.control, name: "expenseDate" });
  const conversion = useExpenseConversion({
    group,
    expense,
    currency,
    amountInCents,
    expenseDate,
    useExchangeRate,
    locale,
  });
  const reportScanFailureMutation = useMutation(
    trpc.receipt.reportFailure.mutationOptions(),
  );
  const scanReceiptMutation = useMutation(trpc.receipt.scan.mutationOptions());
  const receiptScan = useReceiptScan({
    read: (file) => scanReceiptMutation.mutateAsync(file),
    reportFailure: (failure) => reportScanFailureMutation.mutate(failure),
    setValue: form.setValue,
    currency,
    locale,
    reducedMotion:
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    messages: {
      error: t("errors.unexpected"),
      unsupportedImage: t("expenses.receiptScan.unsupportedFormat"),
      tooLarge: t("expenses.receiptScan.fileTooLarge"),
    },
  });

  const createExpenseMutation = useMutation(
    trpc.expense.createExpense.mutationOptions(
      resultMutation({
        onMutate: async (input) => {
          await cancelLists();

          const paidByMember = group.groupMembers.find(
            (m) => m.id === input.paidByGroupMemberId,
          );
          const currentMember = group.thisGroupMember;

          const pendingId = Date.now();
          const listSnapshot = patchLists((old) => {
            const optimisticExpense = {
              id: pendingId,
              groupId: group.id,
              paidByGroupMemberId: input.paidByGroupMemberId,
              amountInCents: input.amountInCents,
              currency: input.currency,
              convertedAmountInCents: input.convertedAmountInCents ?? null,
              convertedCurrency: input.convertedCurrency ?? null,
              description: input.description,
              category: groupOf(input.subcategory),
              subcategory: input.subcategory ?? "other",
              expenseDate: input.expenseDate,
              createdByGroupMemberId: currentMember.id,
              splitMethod: input.splitMethod,
              createdAt: new Date(),
              updatedAt: new Date(),
              paidByGroupMember: paidByMember
                ? {
                    id: paidByMember.id,
                    groupId: group.id,
                    userId: paidByMember.userId,
                    role: paidByMember.role,
                    joinedOn: paidByMember.joinedOn,
                    user: paidByMember.user,
                  }
                : {
                    id: input.paidByGroupMemberId,
                    groupId: group.id,
                    userId: "",
                    role: "member" as const,
                    joinedOn: new Date(),
                    user: { email: "", name: t("common.unknown"), image: null },
                  },
              createdByGroupMember: {
                id: currentMember.id,
                groupId: group.id,
                userId: currentMember.userId,
                role: currentMember.role,
                joinedOn: currentMember.joinedOn,
                user: currentMember.user,
              },
              expenseSplits: input.splits.map((split, index) => {
                const member = group.groupMembers.find(
                  (m) => m.id === split.groupMemberId,
                );
                return {
                  id: Date.now() + index,
                  createdAt: new Date(),
                  expenseId: Date.now(),
                  groupMemberId: split.groupMemberId,
                  amountInCents: split.amountInCents,
                  percentage: split.percentage,
                  shares: split.shares ?? null,
                  ownAmountInCents: split.ownAmountInCents,
                  groupMember: member
                    ? {
                        id: member.id,
                        groupId: group.id,
                        userId: member.userId,
                        role: member.role,
                        joinedOn: member.joinedOn,
                        user: member.user,
                      }
                    : {
                        id: split.groupMemberId,
                        groupId: group.id,
                        userId: "",
                        role: "member" as const,
                        joinedOn: new Date(),
                        user: {
                          email: "",
                          name: t("common.unknown"),
                          image: null,
                        },
                      },
                };
              }),
              isPending: true,
            };

            const updatedPages = old.pages.map((page, pageIndex) => {
              if (page.success === false) return page;
              if (pageIndex !== 0) return page;

              return {
                ...page,
                data: {
                  ...page.data,
                  items: [optimisticExpense, ...page.data.items],
                },
              };
            });

            return { ...old, pages: updatedPages };
          });

          return listSnapshot;
        },
        rollback: restoreSnapshot(queryClient),
        onFailure: (message) =>
          toast.error(t("expenses.createFailed"), {
            description: message ?? t("errors.unexpected"),
          }),
        onSuccess: (created) => {
          toast.success(t("expenses.createSuccess"));
          invalidateAll();
          if (closeOnSubmit) return;
          onSuccess?.(created.id);
          onClose();
          form.reset();
          setView("details");
        },
      }),
    ),
  );

  const updateExpenseMutation = useMutation(
    trpc.expense.updateExpense.mutationOptions(
      resultMutation({
        onMutate: async (input) => {
          if (!expense || !expenseQueryKey) return;
          await queryClient.cancelQueries(
            trpc.expense.getExpense.queryOptions({
              expenseId: expense.id,
            }),
          );

          const previousData = queryClient.getQueryData(expenseQueryKey);

          queryClient.setQueryData(expenseQueryKey, (old) => {
            if (!old || old.success === false) return old;

            return {
              success: true as const,
              data: {
                ...old.data,
                ...input,
                category: input.subcategory
                  ? groupOf(input.subcategory)
                  : old.data.category,
                subcategory: input.subcategory ?? old.data.subcategory,
                expenseSplits: input.splits
                  ? input.splits.map((split, index) => {
                      const member = group.groupMembers.find(
                        (m) => m.id === split.groupMemberId,
                      );
                      const existingSplit = expense.expenseSplits.find(
                        (s) => s.groupMemberId === split.groupMemberId,
                      );
                      const splits = {
                        ...split,
                        shares: split.shares ?? null,
                        id: Date.now() + index,
                        createdAt: new Date(),
                        expenseId: expense.id,
                        groupMember: member
                          ? { ...member, groupId: group.id }
                          : existingSplit
                            ? {
                                id: existingSplit.groupMember.id,
                                groupId: group.id,
                                userId: "",
                                role: "member" as const,
                                joinedOn: new Date(),
                                user: existingSplit.groupMember.user,
                              }
                            : {
                                id: split.groupMemberId,
                                groupId: group.id,
                                userId: "",
                                role: "member" as const,
                                joinedOn: new Date(),
                                user: {
                                  email: "",
                                  name: t("common.unknown"),
                                  image: null,
                                },
                              },
                      };
                      return splits;
                    })
                  : old.data.expenseSplits,
              },
            };
          });

          return [{ queryKey: expenseQueryKey, previous: previousData }];
        },
        rollback: restoreSnapshot(queryClient),
        onFailure: (message, _, errorType) => {
          toast.error(t("expenses.updateFailed"), {
            description: message ?? t("errors.unexpected"),
          });
          invalidateAll(
            errorType === "ConflictError" ? expense?.id : undefined,
          );
        },
        onSuccess: () => {
          toast.success(t("expenses.updateSuccess"));
          invalidateAll(expense?.id);
          if (expense) {
            onSuccess?.(expense.id);
          }
          onClose();
        },
      }),
    ),
  );

  const onSubmit = (values: ExpenseValues) => {
    if (isEditMode) {
      updateExpenseMutation.mutate({
        expenseId: expense.id,
        seen: opened && { ...opened, splits: opened.expenseSplits },
        paidByGroupMemberId: values.paidByGroupMemberId,
        amountInCents: values.amountInCents,
        currency: values.currency,
        description: values.description,
        subcategory: values.subcategory,
        expenseDate: values.expenseDate,
        splits: values.splits,
        splitMethod: values.splitMethod,
        ...conversion.fields,
      });
    } else {
      createExpenseMutation.mutate({
        groupId: group.id,
        paidByGroupMemberId: values.paidByGroupMemberId,
        amountInCents: values.amountInCents,
        currency: values.currency,
        description: values.description,
        subcategory: values.subcategory,
        expenseDate: values.expenseDate,
        splits: values.splits,
        splitMethod: values.splitMethod,
        ...conversion.fields,
        receipt: receiptScan.report(values),
      });
      if (closeOnSubmit) onClose();
    }
  };

  const isPending =
    createExpenseMutation.isPending || updateExpenseMutation.isPending;

  const allMembers = useMemo(() => {
    const members = meFirst(group.groupMembers, group.thisGroupMember.id);
    if (!expense) return members;
    const activeIds = new Set(group.groupMembers.map((m) => m.id));
    const inactiveMembers = expense.expenseSplits
      .filter((s) => !activeIds.has(s.groupMemberId))
      .map((s) => ({
        ...s.groupMember,
        isActive: false,
        placeholderName: null,
      }));
    return [...members, ...inactiveMembers];
  }, [expense, group.groupMembers, group.thisGroupMember.id]);

  return {
    form,
    view,
    setView,
    isEditMode,
    splitMethod,
    amountInCents,
    currency,
    split,
    isPending,
    createExpenseMutation,
    updateExpenseMutation,
    onSubmit,
    group,
    allMembers,
    equalSplits,
    conversion,
    receiptScan,
  };
}

export type UseExpenseFormReturn = ReturnType<typeof useExpenseForm>;
