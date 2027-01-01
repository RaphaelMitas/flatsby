"use client";

import type {
  ExpenseWithSplitsAndMembers,
  GroupWithAccess,
} from "@flatsby/api";
import type { ExpenseValues } from "@flatsby/validators/expenses/schemas";
import type { EditableSplitMethod } from "@flatsby/validators/expenses/split-editing";
import type {
  CurrencyCode,
  ExpenseSplit,
} from "@flatsby/validators/expenses/types";
import type { UsualName } from "@flatsby/validators/expenses/usual-names";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";

import { restoreSnapshot, resultMutation } from "@flatsby/api/resultMutation";
import { toast } from "@flatsby/ui/toast";
import { isExchangeRateFinal } from "@flatsby/validators/expenses/conversion";
import { emptySplit } from "@flatsby/validators/expenses/distribution";
import { expenseChanges } from "@flatsby/validators/expenses/expense-changes";
import {
  editableSplitMethod,
  expenseFormSchema,
  splitState,
} from "@flatsby/validators/expenses/split-editing";
import { isCurrencyCode } from "@flatsby/validators/expenses/types";
import { useExpenseConversion } from "@flatsby/validators/expenses/useExpenseConversion";
import { useReceiptScan } from "@flatsby/validators/expenses/useReceiptScan";
import {
  matchingNames,
  startsWithName,
} from "@flatsby/validators/expenses/usual-names";
import { meFirst } from "@flatsby/validators/group";

import { useCategories } from "~/hooks/use-categories";
import { useTRPC } from "~/trpc/react";
import { useExpenseInvalidation } from "./useExpenseInvalidation";

export type ExpenseFormView = "details" | "split" | "ownThings" | "uneven";

export interface UseExpenseFormProps {
  group: GroupWithAccess;
  expense?: ExpenseWithSplitsAndMembers;
  onClose: () => void;
  onSuccess?: (expenseId: number) => void;
  closeOnSubmit?: boolean;
  unsaved?: Partial<ExpenseValues>;
  onReload?: (unsaved: Partial<ExpenseValues>) => Promise<void>;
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

const initialValues = (
  group: GroupWithAccess,
  expense: ExpenseWithSplitsAndMembers | undefined,
): ExpenseValues => ({
  paidByGroupMemberId: expense?.paidByGroupMemberId ?? group.thisGroupMember.id,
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
  splitMethod:
    expense?.splitMethod === "settlement"
      ? "settlement"
      : editableSplitMethod(expense?.splitMethod, expense?.expenseSplits),
  splits:
    expense?.expenseSplits.map((split) => ({
      groupMemberId: split.groupMemberId,
      amountInCents: split.amountInCents,
      percentage: split.percentage,
      shares: split.shares,
      ownAmountInCents: split.ownAmountInCents,
    })) ?? group.groupMembers.map((member) => emptySplit(member.id)),
});

export function useExpenseForm({
  group,
  expense,
  onClose,
  onSuccess,
  closeOnSubmit,
  unsaved,
  onReload,
}: UseExpenseFormProps) {
  const trpc = useTRPC();
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { groupOf } = useCategories("expense");
  const [view, setView] = useState<ExpenseFormView>("details");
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
    defaultValues: { ...initialValues(group, expense), ...unsaved },
  });

  const {
    amountInCents,
    currency,
    description,
    expenseDate,
    paidByGroupMemberId: payerId,
    subcategory: chosenCategory,
    splitMethod: chosenMethod,
    splits: chosenSplits,
  } = useWatch({
    control: form.control,
    compute: (values: ExpenseValues) => values,
  });

  const [tappedName, tapName] = useState<UsualName>();
  const [choseCategory, setChoseCategory] = useState(false);
  const [choseSplit, setChoseSplit] = useState(false);
  const [untouchedMethod, setUntouchedMethod] = useState<EditableSplitMethod>();
  const [lastUnevenMethod, setLastUnevenMethod] = useState(() => {
    const method = editableSplitMethod(
      expense?.splitMethod,
      expense?.expenseSplits,
    );
    return method === "equal" ? "percentage" : method;
  });
  const remembered =
    tappedName && startsWithName(description, tappedName.name)
      ? tappedName
      : undefined;
  const subcategory =
    remembered && !choseCategory ? remembered.subcategory : chosenCategory;
  const rememberedSplit = choseSplit ? undefined : remembered?.split;
  const splitMethod = editableSplitMethod(
    rememberedSplit?.splitMethod ?? chosenMethod,
  );
  const splits = rememberedSplit?.splits ?? chosenSplits;
  const changeDescription = (next: string) => {
    form.setValue("description", next);
    if (tappedName && !startsWithName(next, tappedName.name)) {
      tapName(undefined);
    }
  };
  const chooseCategory = (next: string | undefined) => {
    form.setValue("subcategory", next);
    setChoseCategory(true);
  };
  const splitEditing = untouchedMethod
    ? {
        method: untouchedMethod,
        splits: splits.map((split) => emptySplit(split.groupMemberId)),
      }
    : { method: splitMethod, splits };
  const chooseSplit = (next: ExpenseSplit[]) => {
    form.setValue("splits", next);
    form.setValue("splitMethod", splitEditing.method);
    setUntouchedMethod(undefined);
    setChoseSplit(true);
  };
  const chooseMethod = (next: EditableSplitMethod) => {
    form.setValue("splitMethod", next);
    if (next !== "equal") setLastUnevenMethod(next);
  };
  const show = (next: ExpenseFormView) => {
    setView(next);
    setUntouchedMethod(next === "uneven" ? lastUnevenMethod : undefined);
  };

  const { data: knownNames } = useQuery(
    trpc.expense.getUsualNames.queryOptions(
      { groupId: group.id },
      { enabled: !isEditMode },
    ),
  );
  const names =
    remembered || isEditMode || !knownNames?.success
      ? []
      : matchingNames(knownNames.data, {
          typed: description,
          amountInCents,
          currency,
          choseSplit,
        });

  const split = splitState({
    method: splitMethod,
    splits,
    totalAmountCents: amountInCents,
    currency,
    locale,
  });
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

  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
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
          const isConflict = errorType === "ConflictError";
          invalidateAll(isConflict ? expense?.id : undefined);
          if (isConflict && isOpen.current) return;
          toast.error(t("expenses.updateFailed"), {
            description: message ?? t("errors.unexpected"),
          });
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

  const isSaving = useRef(false);
  const onSubmit = (typed: ExpenseValues) => {
    if (isSaving.current) return;
    isSaving.current = true;
    const onSettled = () => {
      isSaving.current = false;
    };
    const values = rememberedSplit
      ? expenseFormSchema.parse({ ...typed, subcategory, ...rememberedSplit })
      : { ...typed, subcategory };
    if (opened) {
      const { details, money } = expenseChanges(
        {
          ...expenseFormSchema.safeParse(initialValues(group, opened)).data,
          convertedAmountInCents: opened.convertedAmountInCents,
        },
        { ...values, ...conversion.fields },
      );
      const { amountInCents, currency, convertedAmountInCents, splitMethod } =
        opened;
      updateExpenseMutation.mutate(
        {
          expenseId: opened.id,
          ...details,
          ...(money && {
            ...money,
            seen: {
              amountInCents,
              currency,
              convertedAmountInCents,
              splitMethod,
              splits: opened.expenseSplits,
            },
          }),
        },
        { onSettled },
      );
    } else {
      createExpenseMutation.mutate(
        {
          ...values,
          groupId: group.id,
          ...conversion.fields,
          receipt: receiptScan.report(values),
        },
        { onSettled },
      );
      if (closeOnSubmit) onClose();
    }
  };
  const reloadMutation = useMutation({
    mutationFn: async () =>
      onReload?.(
        expenseChanges(initialValues(group, opened), form.getValues()).details,
      ),
    onError: () => toast.error(t("expenses.failedToLoadExpense")),
  });

  const isOutdated =
    updateExpenseMutation.data?.success === false &&
    updateExpenseMutation.data.error.type === "ConflictError";
  const isPending =
    createExpenseMutation.isPending || updateExpenseMutation.isPending;

  const home = meFirst(group.groupMembers, group.thisGroupMember.id);
  const homeIds = new Set(home.map((member) => member.id));
  const allMembers = [
    ...home,
    ...(expense?.expenseSplits ?? [])
      .filter((split) => !homeIds.has(split.groupMemberId))
      .map((split) => ({
        ...split.groupMember,
        isActive: false,
        placeholderName: null,
      })),
  ];
  const people = {
    meId: group.thisGroupMember.id,
    home,
    others: expense ? [expense.paidByGroupMember, ...allMembers] : [],
  };

  return {
    form,
    view,
    show,
    isEditMode,
    isSettlement: chosenMethod === "settlement",
    splitMethod,
    amountInCents,
    currency,
    split,
    isPending,
    createExpenseMutation,
    updateExpenseMutation,
    onSubmit,
    people,
    payerId,
    expenseDate,
    names,
    tapName: (usual: UsualName) => {
      tapName(usual);
      if (!startsWithName(description, usual.name)) {
        form.setValue("description", usual.name);
      }
    },
    description,
    changeDescription,
    subcategory,
    chooseCategory,
    splitEditing,
    chooseSplit,
    chooseMethod,
    isOutdated,
    reloadMutation,
    allMembers,
    equalSplits,
    conversion,
    receiptScan,
  };
}

export type UseExpenseFormReturn = ReturnType<typeof useExpenseForm>;
