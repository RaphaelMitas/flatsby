import { Effect } from "effect";
import { z } from "zod/v4";

import { and, eq, inArray, isNotNull, ne, or } from "@flatsby/db";
import {
  accounts,
  analyticsConsents,
  creditBalances,
  expenses,
  expenseSplits,
  groupMembers,
  passkeys,
  sessions,
  shoppingLists,
  users,
  verificationTokens,
} from "@flatsby/db/schema";
import { updateAvatarInputSchema } from "@flatsby/validators/avatar";
import {
  subscriptionDataSchema,
  usageDataSchema,
} from "@flatsby/validators/billing";
import { groupSchema, hasJoined } from "@flatsby/validators/group";
import { paypalHandleInputSchema } from "@flatsby/validators/payment";
import { shoppingListSchema } from "@flatsby/validators/shopping-list";
import {
  logAnalyticsConsentInputSchema,
  setAnalyticsOptOutInputSchema,
  updateConsentInputSchema,
  updateUserNameFormSchema,
  userDataExportSchema,
  userSchema,
} from "@flatsby/validators/user";

import type { AvatarStore } from "../utils/avatar";
import { runResult } from "../effect/runtime";
import { CurrentRequest } from "../effect/services/CurrentRequest";
import { Database } from "../effect/services/Database";
import { ErrorReporter } from "../effect/services/ErrorReporter";
import { Errors, ExternalServiceError, fail, getApiResultZod } from "../errors";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { GroupUtils, memberName } from "../utils";
import { blobAvatarStore, isJpeg, isUploadedAvatar } from "../utils/avatar";
import { getCreditUsage } from "../utils/credits";

const includedPlan = {
  planId: "included",
  // i18n-ignore
  planName: "Free",
};

const blobFailed = (operation: string) => (cause: unknown) =>
  new ExternalServiceError({
    messageKey: "errors.updatePhotoFailed",
    service: "blob",
    operation,
    cause,
  });

const replaceImage = Effect.fn("User.replaceImage")(function* (
  userId: string,
  image: string | null,
) {
  const database = yield* Database;
  const [previous] = yield* database.query(
    "transaction: replace avatar",
    (db) =>
      db.transaction(async (trx) => {
        const rows = await trx
          .select({ image: users.image })
          .from(users)
          .where(eq(users.id, userId))
          .for("update");
        await trx.update(users).set({ image }).where(eq(users.id, userId));
        return rows;
      }),
    { messageKey: "errors.updatePhotoFailed", table: "users" },
  );
  if (!previous) {
    return yield* fail.database(
      "replace avatar",
      "users",
      undefined,
      "errors.updatePhotoFailed",
    );
  }
  return previous.image;
});

const discardAvatar = Effect.fn("User.discardAvatar")(function* (
  store: AvatarStore,
  url: string,
) {
  const { user, path, requestId } = yield* CurrentRequest;
  const reporter = yield* ErrorReporter;
  yield* Effect.tryPromise({
    try: () => store.remove(url),
    catch: blobFailed("remove avatar"),
  }).pipe(
    Effect.catch((error) =>
      reporter.capture({
        error,
        operation: `${path}: remove avatar`,
        distinctId: user.id,
        additionalProperties: { requestId },
      }),
    ),
  );
});

const discardUploadedAvatar = (
  store: AvatarStore,
  userId: string,
  image: string | null | undefined,
) =>
  isUploadedAvatar(userId, image) ? discardAvatar(store, image) : Effect.void;

export const userRouter = createTRPCRouter({
  getCurrentUser: protectedProcedure.query(({ ctx }) => {
    const user = ctx.session.user;
    return user;
  }),

  getUsage: protectedProcedure
    .output(usageDataSchema)
    .query(async ({ ctx }) => {
      const { balance, usage } = await getCreditUsage(ctx.session.user.id);
      return { credits: { balance: Math.max(balance, 1), usage } };
    }),

  getSubscription: protectedProcedure
    .output(subscriptionDataSchema)
    .query(() => includedPlan),

  getCurrentUserWithGroups: protectedProcedure
    .output(
      getApiResultZod(
        z.object({
          user: userSchema
            .extend({
              lastGroupUsed: groupSchema.nullable(),
              lastShoppingListUsed: shoppingListSchema.nullable(),
            })
            .optional(),
          groups: z.array(
            groupSchema
              .pick({ id: true, name: true, profilePicture: true })
              .extend({ memberCount: z.number() }),
          ),
        }),
      ),
    )
    .query(async ({ ctx }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          const groups = yield* database.query(
            "fetch user groups on groupMembers",
            (db) =>
              db.query.groupMembers.findMany({
                columns: {},
                where: and(
                  eq(groupMembers.userId, ctx.session.user.id),
                  eq(groupMembers.isActive, true),
                ),
                with: {
                  group: {
                    columns: {
                      id: true,
                      name: true,
                      profilePicture: true,
                    },
                    with: {
                      groupMembers: {
                        columns: { userId: true },
                        where: (members, { eq }) => eq(members.isActive, true),
                      },
                    },
                  },
                  user: {
                    with: {
                      lastGroupUsed: true,
                      lastShoppingListUsed: true,
                    },
                  },
                },
              }),
          );
          const user = groups[0]?.user;
          const activeGroupIds = new Set(groups.map(({ group }) => group.id));
          return {
            user: user
              ? {
                  ...user,
                  lastGroupUsed:
                    user.lastGroupUsed !== null &&
                    activeGroupIds.has(user.lastGroupUsed.id)
                      ? user.lastGroupUsed
                      : null,
                  lastShoppingListUsed:
                    user.lastShoppingListUsed !== null &&
                    activeGroupIds.has(user.lastShoppingListUsed.groupId)
                      ? user.lastShoppingListUsed
                      : null,
                }
              : undefined,
            groups: groups.map(
              ({ group: { groupMembers: members, ...group } }) => ({
                ...group,
                memberCount: members.filter(hasJoined).length,
              }),
            ),
          };
        }),
      ),
    ),

  updateUserName: protectedProcedure
    .input(updateUserNameFormSchema)
    .output(
      getApiResultZod(
        z.object({ user: z.array(userSchema.pick({ id: true })) }),
      ),
    )
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const name = input.name.trim();
          if (name.length === 0) {
            return yield* Errors.validation("errors.invalidName");
          }
          const database = yield* Database;
          const user = yield* database.query(
            "update user name",
            (db) =>
              db
                .update(users)
                .set({ name })
                .where(eq(users.id, ctx.session.user.id))
                .returning({ id: users.id }),
            { messageKey: "errors.updateNameFailed", table: "users" },
          );
          return { user };
        }),
      ),
    ),

  updateAvatar: protectedProcedure
    .input(updateAvatarInputSchema)
    .output(getApiResultZod(z.object({ image: z.string() })))
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const jpeg = Buffer.from(input.imageBase64, "base64");
          if (!isJpeg(jpeg)) {
            return yield* Errors.validation("errors.photoNotJpeg");
          }
          const userId = ctx.session.user.id;
          const store = ctx.avatarStore ?? blobAvatarStore;
          const image = yield* Effect.tryPromise({
            try: () => store.put(userId, jpeg),
            catch: blobFailed("upload avatar"),
          });
          const previous = yield* replaceImage(userId, image).pipe(
            Effect.tapError(() => discardAvatar(store, image)),
          );
          yield* discardUploadedAvatar(store, userId, previous);
          return { image };
        }),
      ),
    ),

  removeAvatar: protectedProcedure
    .output(getApiResultZod(z.object({ image: z.null() })))
    .mutation(async ({ ctx }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const userId = ctx.session.user.id;
          const previous = yield* replaceImage(userId, null);
          yield* discardUploadedAvatar(
            ctx.avatarStore ?? blobAvatarStore,
            userId,
            previous,
          );
          return { image: null };
        }),
      ),
    ),

  updatePaypalHandle: protectedProcedure
    .input(paypalHandleInputSchema)
    .output(getApiResultZod(z.string().nullable()))
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const paypalHandle = input.paypalHandle || null;
          const database = yield* Database;
          yield* database.query(
            "update paypal handle",
            (db) =>
              db
                .update(users)
                .set({ paypalHandle })
                .where(eq(users.id, ctx.session.user.id)),
            { messageKey: "errors.updatePaypalHandleFailed", table: "users" },
          );
          return paypalHandle;
        }),
      ),
    ),

  deleteUser: protectedProcedure
    .output(getApiResultZod(z.object({ success: z.boolean() })))
    .mutation(async ({ ctx }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          const user = ctx.session.user;
          const image = yield* database.query(
            "transaction: delete user and cleanup related data",
            (db) =>
              db.transaction(async (trx) => {
                const userGroups = await trx
                  .selectDistinct({ groupId: groupMembers.groupId })
                  .from(groupMembers)
                  .where(eq(groupMembers.userId, user.id))
                  .orderBy(groupMembers.groupId);
                for (const { groupId } of userGroups) {
                  await GroupUtils.lockGroup(trx, groupId);
                }

                const [current] = await trx
                  .update(users)
                  .set({ lastGroupUsed: null, lastShoppingListUsed: null })
                  .where(eq(users.id, user.id))
                  .returning({ image: users.image });

                const userGroupMemberships =
                  await trx.query.groupMembers.findMany({
                    where: eq(groupMembers.userId, user.id),
                    columns: {
                      id: true,
                      groupId: true,
                      role: true,
                      joinedOn: true,
                    },
                    with: {
                      group: {
                        columns: { id: true },
                        with: {
                          groupMembers: {
                            where: and(
                              isNotNull(groupMembers.userId),
                              ne(groupMembers.userId, user.id),
                            ),
                            columns: {
                              id: true,
                              role: true,
                              joinedOn: true,
                            },
                          },
                        },
                      },
                    },
                  });

                for (const membership of userGroupMemberships) {
                  const {
                    id: groupMemberId,
                    groupId,
                    role,
                    group,
                  } = membership;
                  const isAdmin = role === "admin";

                  const otherMembers = group.groupMembers;
                  const otherAdmins = otherMembers.filter(
                    (member) => member.role === "admin",
                  );

                  if (otherMembers.length > 0) {
                    await GroupUtils.detachMemberFromItems(trx, groupMemberId);
                  }
                  if (isAdmin) {
                    if (otherAdmins.length > 0) {
                      await trx
                        .delete(groupMembers)
                        .where(eq(groupMembers.id, groupMemberId));
                    } else if (otherMembers.length > 0) {
                      const sortedMembers = otherMembers.sort((a, b) =>
                        a.joinedOn < b.joinedOn ? -1 : 1,
                      );
                      const newAdmin = sortedMembers[0];

                      if (newAdmin?.id === undefined) {
                        throw new Error("Couldn't find a new admin");
                      }
                      await trx
                        .update(groupMembers)
                        .set({ role: "admin" })
                        .where(eq(groupMembers.id, newAdmin.id));

                      await trx
                        .delete(groupMembers)
                        .where(eq(groupMembers.id, groupMemberId));
                    } else {
                      await GroupUtils.deleteGroupData(trx, groupId);
                    }
                  } else {
                    await trx
                      .delete(groupMembers)
                      .where(eq(groupMembers.id, groupMemberId));
                  }
                }

                if (user.email)
                  await trx
                    .delete(verificationTokens)
                    .where(eq(verificationTokens.identifier, user.email));
                await trx.delete(accounts).where(eq(accounts.userId, user.id));
                await trx.delete(passkeys).where(eq(passkeys.userId, user.id));
                await trx.delete(sessions).where(eq(sessions.userId, user.id));
                await trx.delete(users).where(eq(users.id, user.id));

                return current?.image;
              }),
          );
          yield* discardUploadedAvatar(
            ctx.avatarStore ?? blobAvatarStore,
            user.id,
            image,
          );
          return { success: true };
        }),
      ),
    ),

  updateConsent: protectedProcedure
    .input(updateConsentInputSchema)
    .output(getApiResultZod(z.object({ success: z.boolean() })))
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          return yield* database.query(
            "update consent",
            async (db) => {
              const now = new Date();
              const updateData: Record<string, unknown> = {};

              if (input.termsAccepted) {
                updateData.termsAcceptedAt = now;
                updateData.termsVersion = input.version;
              }
              if (input.privacyAccepted) {
                updateData.privacyAcceptedAt = now;
                updateData.privacyVersion = input.version;
              }

              await db
                .update(users)
                .set(updateData)
                .where(eq(users.id, ctx.session.user.id));

              return { success: true };
            },
            { messageKey: "errors.updateConsentFailed", table: "users" },
          );
        }),
      ),
    ),

  setAnalyticsOptOut: protectedProcedure
    .input(setAnalyticsOptOutInputSchema)
    .output(getApiResultZod(z.object({ success: z.boolean() })))
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          return yield* database.query(
            "set analytics opt-out",
            async (db) => {
              await db
                .update(users)
                .set({ analyticsOptOut: input.optOut })
                .where(eq(users.id, ctx.session.user.id));
              return { success: true };
            },
            { messageKey: "errors.updateAnalyticsFailed", table: "users" },
          );
        }),
      ),
    ),

  logAnalyticsConsent: protectedProcedure
    .input(logAnalyticsConsentInputSchema)
    .output(getApiResultZod(z.object({ success: z.boolean() })))
    .mutation(async ({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          return yield* database.query(
            "log analytics consent",
            async (db) => {
              await db
                .insert(analyticsConsents)
                .values({ ...input, userId: ctx.session.user.id });
              return { success: true };
            },
            {
              messageKey: "errors.updateAnalyticsFailed",
              table: "analytics_consent",
            },
          );
        }),
      ),
    ),

  exportUserData: protectedProcedure
    .output(getApiResultZod(userDataExportSchema))
    .query(async ({ ctx }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const database = yield* Database;
          return yield* database.query(
            "export user data",
            async (db) => {
              const userId = ctx.session.user.id;

              const user = await db.query.users.findFirst({
                where: eq(users.id, userId),
                columns: {
                  id: true,
                  name: true,
                  email: true,
                  image: true,
                  createdAt: true,
                  termsAcceptedAt: true,
                  termsVersion: true,
                  privacyAcceptedAt: true,
                  privacyVersion: true,
                  analyticsOptOut: true,
                  paypalHandle: true,
                },
              });

              if (!user) {
                throw new Error("User not found");
              }

              const signInMethods = await db.query.accounts.findMany({
                where: eq(accounts.userId, userId),
                columns: { providerId: true, accountId: true, createdAt: true },
              });

              const userPasskeys = await db.query.passkeys.findMany({
                where: eq(passkeys.userId, userId),
                columns: { name: true, createdAt: true, backedUp: true },
              });

              const analyticsConsentLog =
                await db.query.analyticsConsents.findMany({
                  where: eq(analyticsConsents.userId, userId),
                  columns: {
                    screens: true,
                    recordings: true,
                    version: true,
                    platform: true,
                    createdAt: true,
                  },
                });

              const aiUsage = await db.query.creditBalances.findMany({
                where: eq(creditBalances.userId, userId),
                columns: { monthStart: true, used: true },
              });

              const userSessions = await db.query.sessions.findMany({
                where: eq(sessions.userId, userId),
                columns: {
                  createdAt: true,
                  expiresAt: true,
                  ipAddress: true,
                  userAgent: true,
                },
              });

              const userGroups = await db.query.groupMembers.findMany({
                where: and(
                  eq(groupMembers.userId, userId),
                  eq(groupMembers.isActive, true),
                ),
                columns: {
                  id: true,
                  role: true,
                  joinedOn: true,
                },
                with: {
                  group: {
                    columns: {
                      id: true,
                      name: true,
                    },
                    with: {
                      groupMembers: {
                        columns: {
                          id: true,
                          placeholderName: true,
                          isActive: true,
                        },
                        with: { user: { columns: { name: true } } },
                      },
                    },
                  },
                },
              });

              const groupIds = userGroups.map((g) => g.group.id);
              const memberIds = userGroups.map((g) => g.id);

              const userShoppingLists =
                groupIds.length > 0
                  ? await db.query.shoppingLists.findMany({
                      where: inArray(shoppingLists.groupId, groupIds),
                      columns: {
                        id: true,
                        name: true,
                        groupId: true,
                      },
                      with: {
                        shoppingListItems: {
                          columns: {
                            id: true,
                            name: true,
                            categoryId: true,
                            completed: true,
                            createdAt: true,
                            completedAt: true,
                            createdByGroupMemberId: true,
                            completedByGroupMemberId: true,
                          },
                        },
                      },
                    })
                  : [];

              const userExpenses =
                memberIds.length > 0
                  ? await db.query.expenses.findMany({
                      where: or(
                        inArray(expenses.paidByGroupMemberId, memberIds),
                        inArray(expenses.createdByGroupMemberId, memberIds),
                        inArray(
                          expenses.id,
                          db
                            .select({ id: expenseSplits.expenseId })
                            .from(expenseSplits)
                            .where(
                              inArray(expenseSplits.groupMemberId, memberIds),
                            ),
                        ),
                      ),
                      columns: {
                        id: true,
                        groupId: true,
                        description: true,
                        amountInCents: true,
                        currency: true,
                        convertedAmountInCents: true,
                        convertedCurrency: true,
                        category: true,
                        subcategory: true,
                        splitMethod: true,
                        expenseDate: true,
                        paidByGroupMemberId: true,
                        createdByGroupMemberId: true,
                      },
                      with: {
                        expenseSplits: {
                          columns: {
                            groupMemberId: true,
                            amountInCents: true,
                            percentage: true,
                            shares: true,
                          },
                        },
                      },
                    })
                  : [];

              return {
                exportedAt: new Date(),
                user,
                signInMethods,
                passkeys: userPasskeys,
                analyticsConsents: analyticsConsentLog,
                aiUsage,
                sessions: userSessions,
                groups: userGroups.map((g) => ({
                  id: g.group.id,
                  name: g.group.name,
                  memberId: g.id,
                  role: g.role,
                  joinedOn: g.joinedOn,
                  members: g.group.groupMembers.map((m) => ({
                    memberId: m.id,
                    name: memberName(m),
                    active: m.isActive,
                  })),
                })),
                shoppingLists: userShoppingLists.map((sl) => ({
                  id: sl.id,
                  name: sl.name,
                  groupId: sl.groupId,
                  items: sl.shoppingListItems,
                })),
                expenses: userExpenses.map(({ expenseSplits, ...expense }) => ({
                  ...expense,
                  splits: expenseSplits,
                })),
              };
            },
            { messageKey: "errors.exportDataFailed", table: "users" },
          );
        }),
      ),
    ),
});
