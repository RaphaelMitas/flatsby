import type { Translate } from "@flatsby/i18n/message-key";
import { z } from "zod/v4";

import { msg } from "@flatsby/i18n/message-key";

import { categoryKeySchema } from "./categories";
import { formatDateShort } from "./dates";

export const shoppingListNameSchema = z
  .string()
  .min(1, {
    message: msg("shoppingList.validation.nameRequired"),
  })
  .max(32, {
    message: msg("shoppingList.validation.nameTooLong"),
  });

export const shoppingListIconSchema = z
  .string()
  .min(1, {
    message: msg("shoppingList.validation.iconRequired"),
  })
  .max(32, {
    message: msg("shoppingList.validation.iconInvalid"),
  })
  .optional()
  .nullable();

export const shoppingListDescriptionSchema = z
  .string()
  .min(1, {
    message: msg("shoppingList.validation.descriptionRequired"),
  })
  .max(256, {
    message: msg("shoppingList.validation.descriptionTooLong"),
  })
  .optional()
  .nullable();

export const shoppingListSchema = z.object({
  id: z.number(),
  name: shoppingListNameSchema,
  icon: shoppingListIconSchema,
  description: shoppingListDescriptionSchema,
  createdAt: z.date(),
});
export type ShoppingList = z.infer<typeof shoppingListSchema>;

export const createShoppingListSchema = shoppingListSchema
  .pick({
    name: true,
    icon: true,
    description: true,
  })
  .extend({
    groupId: z.number(),
  });

export const updateShoppingListSchema = shoppingListSchema
  .pick({
    name: true,
  })
  .extend({
    shoppingListId: shoppingListSchema.shape.id,
  });

export const deleteShoppingListSchema = z.object({
  shoppingListId: shoppingListSchema.shape.id,
  groupId: z.number(),
});

export const shoppingListFormSchema = shoppingListSchema.pick({
  name: true,
  icon: true,
  description: true,
});
export type ShoppingListFormValues = z.infer<typeof shoppingListFormSchema>;

export const shoppingListItemNameSchema = z
  .string()
  .min(1, {
    message: msg("shoppingList.validation.itemNameRequired"),
  })
  .max(64, {
    message: msg("shoppingList.validation.itemNameTooLong"),
  });

export const shoppingListItemSchema = z.object({
  id: z.number(),
  name: shoppingListItemNameSchema,
  categoryId: categoryKeySchema,
  createdAt: z.date(),
  completed: z.boolean(),
  createdByGroupMemberId: z.number().nullable(),
  completedByGroupMemberId: z.number().nullable(),
  completedAt: z.date().nullable(),
  claimedByGroupMemberId: z.number().nullable(),
  isPending: z.boolean().optional(),
});
export type ShoppingListItem = z.infer<typeof shoppingListItemSchema>;

export const storedShoppingListItemSchema = shoppingListItemSchema.extend({
  name: z.string(),
});

export const createShoppingListItemSchema = shoppingListItemSchema
  .pick({
    name: true,
    categoryId: true,
  })
  .extend({
    groupId: z.number(),
    shoppingListId: shoppingListSchema.shape.id,
  });

export const updateShoppingListItemSchema = shoppingListItemSchema
  .pick({
    id: true,
    name: true,
    categoryId: true,
  })
  .extend({
    completed: z.boolean().optional(),
    tickedAt: z.date().optional(),
    everyPurchase: z.boolean().optional(),
  });

export type UpdateShoppingListItemInput = z.infer<
  typeof updateShoppingListItemSchema
>;

export const deleteShoppingListItemSchema = shoppingListItemSchema
  .pick({ id: true })
  .extend({ purchasesUntil: z.date().optional() });

export const claimShoppingListItemSchema = shoppingListItemSchema
  .pick({ id: true })
  .extend({ groupMemberId: z.number().nullable() });
export type ClaimShoppingListItemInput = z.infer<
  typeof claimShoppingListItemSchema
>;

export const createShoppingListItemFormSchema = shoppingListItemSchema.pick({
  name: true,
  categoryId: true,
});
export type CreateShoppingListItemFormValues = z.infer<
  typeof createShoppingListItemFormSchema
>;

export const editShoppingListItemFormSchema = shoppingListItemSchema.pick({
  name: true,
  categoryId: true,
  completed: true,
});
export type EditShoppingListItemFormValues = z.infer<
  typeof editShoppingListItemFormSchema
>;

export const suggestItemsSchema = z.object({
  groupId: z.number(),
  query: z.string().min(1).max(64),
});

export const suggestItemsOutputSchema = z.object({
  name: shoppingListItemNameSchema,
  frequency: z.number(),
  categoryId: categoryKeySchema,
});

export interface ItemClaimer {
  name: string | null;
  image: string | null;
  mine: boolean;
}

export interface NamedMember {
  id: number;
  user: { name: string; image?: string | null };
}

export const memberClaimer = (
  member: NamedMember,
  currentMemberId: number | undefined,
): ItemClaimer => ({
  name: member.user.name,
  image: member.user.image ?? null,
  mine: member.id === currentMemberId,
});

export const itemClaimer = (
  item: Pick<ShoppingListItem, "completed" | "claimedByGroupMemberId">,
  groupMembers: NamedMember[],
  currentMemberId: number | undefined,
): ItemClaimer | null => {
  if (item.completed || item.claimedByGroupMemberId == null) return null;
  const member = groupMembers.find((m) => m.id === item.claimedByGroupMemberId);
  if (!member) {
    const mine = item.claimedByGroupMemberId === currentMemberId;
    return { name: null, image: null, mine };
  }
  return memberClaimer(member, currentMemberId);
};

export const canClaim = (
  item: Pick<ShoppingListItem, "completed">,
  currentMemberId: number | undefined,
) => !item.completed && currentMemberId !== undefined;

export const claimerName = (claimer: ItemClaimer, t: Translate) => {
  if (claimer.mine) return t("shoppingList.item.you");
  return claimer.name ?? t("shoppingList.item.someone");
};

export const claimedByLabel = (claimer: ItemClaimer, t: Translate) => {
  if (claimer.mine) return t("shoppingList.item.claimedByYou");
  if (claimer.name === null) return t("shoppingList.item.claimedBySomeone");
  return t("shoppingList.item.claimedBy", { name: claimer.name });
};

export const itemHistory = (
  item: Pick<
    ShoppingListItem,
    | "createdAt"
    | "createdByGroupMemberId"
    | "completed"
    | "completedAt"
    | "completedByGroupMemberId"
  >,
  groupMembers: NamedMember[],
  t: Translate,
  locale: Intl.LocalesArgument,
) => {
  const byOn = (memberId: number | null, date: Date) =>
    t("shoppingList.item.byOn", {
      name:
        groupMembers.find((m) => m.id === memberId)?.user.name ??
        t("common.unknown"),
      date: formatDateShort(date, locale),
    });
  return {
    added: byOn(item.createdByGroupMemberId, item.createdAt),
    done:
      item.completed && item.completedAt
        ? byOn(item.completedByGroupMemberId, item.completedAt)
        : null,
  };
};
