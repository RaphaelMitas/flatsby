"use client";

import { useState } from "react";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";

import { restoreSnapshot, resultMutation } from "@flatsby/api/resultMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@flatsby/ui/alert-dialog";
import { Button } from "@flatsby/ui/button";
import LoadingSpinner from "@flatsby/ui/custom/loadingSpinner";
import { useMediaQuery } from "@flatsby/ui/hooks/use-media-query";
import { ScrollArea } from "@flatsby/ui/scroll-area";
import { toast } from "@flatsby/ui/toast";

import type { UseExpenseFormProps } from "./useExpenseForm";
import type { ExpenseAction } from "./useExpenseSelection";
import { useGroupContext } from "~/app/_components/context/group-context";
import { useTRPC } from "~/trpc/react";
import { ExpenseDetailContent } from "./ExpenseDetailContent";
import { ExpenseFormInline } from "./ExpenseFormInline";
import { useExpenseInvalidation } from "./useExpenseInvalidation";

interface ExpenseDetailPanelProps {
  selectedExpenseId: number | null;
  action: ExpenseAction | null;
  onBack: () => void;
  onSelectExpense: (expenseId: number) => void;
  onEditExpense: (expenseId: number) => void;
}

export function ExpenseDetailPanel({
  selectedExpenseId,
  action,
  onBack,
  onSelectExpense,
  onEditExpense,
}: ExpenseDetailPanelProps) {
  const trpc = useTRPC();
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { currentGroup } = useGroupContext();
  const isLargeScreen = useMediaQuery("lg");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const groupId = currentGroup?.id ?? 0;

  const { data: groupData } = useSuspenseQuery(
    trpc.group.getGroup.queryOptions({ id: groupId }),
  );

  const { cancelLists, patchLists, invalidateAll } =
    useExpenseInvalidation(groupId);

  const deleteExpenseMutation = useMutation(
    trpc.expense.deleteExpense.mutationOptions(
      resultMutation({
        onMutate: async (input) => {
          await cancelLists();

          const listSnapshot = patchLists((old) => {
            const updatedPages = old.pages.map((page) => {
              if (page.success === false) return page;

              return {
                ...page,
                data: {
                  ...page.data,
                  items: page.data.items.filter(
                    (item) => item.id !== input.expenseId,
                  ),
                },
              };
            });

            return { ...old, pages: updatedPages };
          });

          return listSnapshot;
        },
        rollback: restoreSnapshot(queryClient),
        onFailure: (message) =>
          toast.error(t("expenses.deleteFailed"), {
            description: message ?? t("errors.unexpected"),
          }),
        onSuccess: () => {
          toast.success(t("expenses.deleteSuccess"));
          invalidateAll();
          onBack();
        },
      }),
    ),
  );

  if (!groupData.success) {
    return null;
  }

  if (action === "create") {
    return (
      <ExpenseFormInline
        group={groupData.data}
        onClose={onBack}
        onSuccess={(expenseId) => onSelectExpense(expenseId)}
        closeOnSubmit={!isLargeScreen}
      />
    );
  }

  if (selectedExpenseId) {
    return (
      <ExpenseDetailPanelContent
        expenseId={selectedExpenseId}
        action={action}
        groupData={groupData}
        onBack={onBack}
        onEdit={() => onEditExpense(selectedExpenseId)}
        onDelete={() => setShowDeleteDialog(true)}
        isDeleting={deleteExpenseMutation.isPending}
        showDeleteDialog={showDeleteDialog}
        setShowDeleteDialog={setShowDeleteDialog}
        handleDelete={() => {
          deleteExpenseMutation.mutate({ expenseId: selectedExpenseId });
          setShowDeleteDialog(false);
        }}
        onSelectExpense={onSelectExpense}
      />
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <ReceiptText className="text-muted-foreground h-16 w-16" />
      <div>
        <p className="text-lg font-semibold">{t("expenses.selectExpense")}</p>
        <p className="text-muted-foreground text-sm">
          {t("expenses.selectExpenseHint")}
        </p>
      </div>
    </div>
  );
}

function ExpenseEditing({
  refetch,
  ...props
}: Pick<UseExpenseFormProps, "group" | "expense" | "onClose" | "onSuccess"> & {
  refetch: (options: { throwOnError: boolean }) => Promise<unknown>;
}) {
  const [{ reloads, unsaved }, setReloaded] = useState<{
    reloads: number;
    unsaved?: UseExpenseFormProps["unsaved"];
  }>({ reloads: 0 });
  return (
    <ExpenseFormInline
      {...props}
      key={reloads}
      unsaved={unsaved}
      onReload={async (kept) => {
        await refetch({ throwOnError: true });
        setReloaded({ reloads: reloads + 1, unsaved: kept });
      }}
    />
  );
}

interface ExpenseDetailPanelContentProps {
  expenseId: number;
  action: ExpenseAction | null;
  groupData: {
    success: true;
    data: Parameters<typeof ExpenseFormInline>[0]["group"];
  };
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
  showDeleteDialog: boolean;
  setShowDeleteDialog: (show: boolean) => void;
  handleDelete: () => void;
  onSelectExpense: (expenseId: number) => void;
}

function ExpenseDetailPanelContent({
  expenseId,
  action,
  groupData,
  onBack,
  onEdit,
  onDelete,
  isDeleting,
  showDeleteDialog,
  setShowDeleteDialog,
  handleDelete,
  onSelectExpense,
}: ExpenseDetailPanelContentProps) {
  const trpc = useTRPC();
  const t = useTranslations();

  const { data: expenseData, refetch } = useSuspenseQuery(
    trpc.expense.getExpense.queryOptions({ expenseId }),
  );
  if (!expenseData.success) {
    return (
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        <p>{expenseData.error.message}</p>
        <Button variant="outline" onClick={onBack}>
          {t("common.back")}
        </Button>
      </div>
    );
  }

  const expense = expenseData.data;

  if (action === "edit") {
    return (
      <ExpenseEditing
        key={expense.id}
        group={groupData.data}
        expense={expense}
        refetch={refetch}
        onClose={onBack}
        onSuccess={onSelectExpense}
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="flex-1">
        <div className="p-4">
          <ExpenseDetailContent
            expense={expense}
            onEdit={onEdit}
            onDelete={onDelete}
            isDeleting={isDeleting}
          />
        </div>
      </ScrollArea>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent data-testid="expense-delete-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("expenses.deleteExpense")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("expenses.deleteExpenseConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="expense-delete-confirm-button"
            >
              {isDeleting ? <LoadingSpinner /> : t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
