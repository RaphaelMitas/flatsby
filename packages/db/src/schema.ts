import type {
  CalendarColor,
  CalendarItemKind,
  Recurrence,
} from "@flatsby/validators/calendar";
import type { CurrencyCode } from "@flatsby/validators/expenses/types";
import type { CategoryRowKind } from "@flatsby/validators/group-categories";
import type {
  ItemisedQuestion,
  ItemisedSnapshot,
} from "@flatsby/validators/itemised";
import type { PinIcon, PinWifi } from "@flatsby/validators/pinboard";
import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTableCreator,
  primaryKey,
  serial,
  text,
  time,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import {
  DEFAULT_TIME_ZONE,
  MAX_CALENDAR_TITLE_LENGTH,
  MAX_TIME_ZONE_LENGTH,
} from "@flatsby/validators/calendar";
import { MAX_EXPENSE_DESCRIPTION_LENGTH } from "@flatsby/validators/expenses/types";
import {
  MAX_GROUP_NAME_LENGTH,
  MAX_PLACEHOLDER_NAME_LENGTH,
} from "@flatsby/validators/group";
import {
  MAX_CATEGORY_DESCRIPTION_LENGTH,
  MAX_CATEGORY_NAME_LENGTH,
} from "@flatsby/validators/group-categories";
import { INVITE_CODE_LENGTH } from "@flatsby/validators/invite";
import { MAX_PAYPAL_HANDLE_LENGTH } from "@flatsby/validators/payment";
import { MAX_PIN_TITLE_LENGTH } from "@flatsby/validators/pinboard";
import { MAX_CONSENT_VERSION_LENGTH } from "@flatsby/validators/user";

export const createTable = pgTableCreator((name) => `flat-cove_${name}`);

export const users = createTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  lastGroupUsed: integer("last_group_used").references(() => groups.id),
  lastShoppingListUsed: integer("last_shopping_list_used").references(
    () => shoppingLists.id,
  ),
  termsAcceptedAt: timestamp("terms_accepted_at"),
  termsVersion: varchar("terms_version", {
    length: MAX_CONSENT_VERSION_LENGTH,
  }),
  privacyAcceptedAt: timestamp("privacy_accepted_at"),
  privacyVersion: varchar("privacy_version", {
    length: MAX_CONSENT_VERSION_LENGTH,
  }),
  analyticsOptOut: boolean("analytics_opt_out").default(false).notNull(),
  paypalHandle: varchar("paypal_handle", { length: MAX_PAYPAL_HANDLE_LENGTH }),
});

export const analyticsConsents = createTable(
  "analytics_consent",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    screens: boolean("screens").notNull(),
    recordings: boolean("recordings").notNull(),
    version: varchar("version", {
      length: MAX_CONSENT_VERSION_LENGTH,
    }).notNull(),
    platform: varchar("platform", { length: 16 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("analytics_consent_user_idx").on(table.userId)],
);

export const creditBalances = createTable(
  "credit_balance",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    monthStart: date("month_start").notNull(),
    used: integer("used").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.monthStart] })],
);

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

export const userAvatars = createTable("user_avatar", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  key: text("key").notNull().unique(),
  jpeg: bytea("jpeg").notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  accounts: many(accounts),
  groupMembers: many(groupMembers),
  lastGroupUsed: one(groups, {
    fields: [users.lastGroupUsed],
    references: [groups.id],
  }),
  lastShoppingListUsed: one(shoppingLists, {
    fields: [users.lastShoppingListUsed],
    references: [shoppingLists.id],
  }),
}));

export const accounts = createTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessions = createTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
});

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const passkeys = createTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: timestamp("created_at"),
    aaguid: text("aaguid"),
  },
  (table) => [
    index("passkey_user_idx").on(table.userId),
    index("passkey_credential_idx").on(table.credentialID),
  ],
);

export const verificationTokens = createTable("verification_token", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

export const rateLimits = createTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const signInCodeRequests = createTable("sign_in_code_request", {
  emailHash: text("email_hash").primaryKey(),
  count: integer("count").notNull(),
  windowStart: timestamp("window_start").notNull(),
});

export const groupMemberRoleEnum = pgEnum("group_member_role", [
  "admin",
  "member",
]);

export const groups = createTable("groups", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: MAX_GROUP_NAME_LENGTH }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  profilePicture: text("profilePicture"),
  currency: varchar("currency", { length: 3 })
    .$type<CurrencyCode>()
    .default("EUR")
    .notNull(),
  convertAutomatically: boolean("convert_automatically"),
});

export const groupMembers = createTable(
  "group_members",
  {
    id: serial("id").primaryKey(),
    groupId: integer("groupId")
      .notNull()
      .references(() => groups.id),
    userId: text("userId"),
    placeholderName: varchar("placeholder_name", {
      length: MAX_PLACEHOLDER_NAME_LENGTH,
    }),
    role: groupMemberRoleEnum("role").notNull(),
    joinedOn: timestamp("joinedOn").defaultNow().notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  (table) => [
    index("group_members_group_user_idx").on(table.groupId, table.userId),
    index("group_members_user_idx").on(table.userId),
    check(
      "group_members_user_or_name",
      sql`${table.userId} is not null or ${table.placeholderName} is not null`,
    ),
  ],
);

export const groupInvites = createTable("group_invites", {
  groupId: integer("group_id")
    .primaryKey()
    .references(() => groups.id, { onDelete: "cascade" }),
  code: varchar("code", { length: INVITE_CODE_LENGTH }).notNull().unique(),
  createdByMemberId: integer("created_by_member_id")
    .notNull()
    .references(() => groupMembers.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

export const groupInvitesRelations = relations(groupInvites, ({ one }) => ({
  group: one(groups, {
    fields: [groupInvites.groupId],
    references: [groups.id],
  }),
  createdByMember: one(groupMembers, {
    fields: [groupInvites.createdByMemberId],
    references: [groupMembers.id],
  }),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  groupMembers: many(groupMembers),
  shoppingLists: many(shoppingLists),
  expenses: many(expenses),
  calendarItems: many(calendarItems),
}));

export const groupMembersRelations = relations(
  groupMembers,
  ({ one, many }) => ({
    group: one(groups, {
      fields: [groupMembers.groupId],
      references: [groups.id],
    }),
    user: one(users, {
      fields: [groupMembers.userId],
      references: [users.id],
    }),
    createdByGroupMember: many(shoppingListItems, {
      relationName: "createdByGroupMember",
    }),
    completedByGroupMember: many(shoppingListItems, {
      relationName: "completedByGroupMember",
    }),
    paidByExpenses: many(expenses, {
      relationName: "paidByGroupMember",
    }),
    createdExpenses: many(expenses, {
      relationName: "createdByGroupMember",
    }),
    expenseSplits: many(expenseSplits),
  }),
);

export const shoppingLists = createTable(
  "shopping_lists",
  {
    id: serial("id").primaryKey(),
    groupId: integer("groupId")
      .notNull()
      .references(() => groups.id),
    name: varchar("name", { length: 256 }).notNull(),
    icon: text("icon"),
    description: text("description"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("shopping_lists_group_idx").on(table.groupId)],
);

export const shoppingListsRelations = relations(
  shoppingLists,
  ({ many, one }) => ({
    shoppingListItems: many(shoppingListItems),
    group: one(groups, {
      fields: [shoppingLists.groupId],
      references: [groups.id],
    }),
  }),
);

export const shoppingListItems = createTable(
  "shopping_list_item",
  {
    id: serial("id").primaryKey(),
    shoppingListId: integer("shoppingListId")
      .notNull()
      .references(() => shoppingLists.id),
    name: varchar("name", { length: 256 }).notNull(),
    categoryId: varchar("categoryId", { length: 50 })
      .default("other")
      .notNull(),
    createdByGroupMemberId: integer("createdByGroupMemberId").references(
      () => groupMembers.id,
    ),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    completed: boolean("completed").notNull(),
    completedByGroupMemberId: integer("completedByGroupMemberId").references(
      () => groupMembers.id,
    ),
    completedAt: timestamp("completedAt"),
    claimedByGroupMemberId: integer("claimedByGroupMemberId").references(
      () => groupMembers.id,
      { onDelete: "set null" },
    ),
  },
  (table) => [
    index("shopping_list_item_list_idx").on(
      table.shoppingListId,
      table.completedAt,
      table.createdAt,
    ),
  ],
);

export const shoppingListItemsRelations = relations(
  shoppingListItems,
  ({ one }) => ({
    shoppingList: one(shoppingLists, {
      fields: [shoppingListItems.shoppingListId],
      references: [shoppingLists.id],
    }),
    createdByGroupMember: one(groupMembers, {
      fields: [shoppingListItems.createdByGroupMemberId],
      references: [groupMembers.id],
      relationName: "createdByGroupMember",
    }),
    completedByGroupMember: one(groupMembers, {
      fields: [shoppingListItems.completedByGroupMemberId],
      references: [groupMembers.id],
      relationName: "completedByGroupMember",
    }),
  }),
);

export const expenses = createTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    groupId: integer("groupId")
      .notNull()
      .references(() => groups.id),
    paidByGroupMemberId: integer("paidByGroupMemberId")
      .notNull()
      .references(() => groupMembers.id),
    amountInCents: integer("amount_in_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    convertedAmountInCents: integer("converted_amount_in_cents"),
    convertedCurrency: varchar("converted_currency", { length: 3 }),
    description: varchar("description", {
      length: MAX_EXPENSE_DESCRIPTION_LENGTH,
    }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    subcategory: varchar("subcategory", { length: 100 }).notNull(),
    expenseDate: timestamp("expenseDate").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    createdByGroupMemberId: integer("createdByGroupMemberId")
      .notNull()
      .references(() => groupMembers.id),
    splitMethod: varchar("split_method", { length: 20 })
      .default("equal")
      .notNull(),
  },
  (table) => [
    index("expenses_group_date_idx").on(
      table.groupId,
      table.expenseDate,
      table.id,
    ),
    index("expenses_group_created_idx").on(table.groupId, table.createdAt),
  ],
);

export const expenseSplits = createTable(
  "expense_splits",
  {
    id: serial("id").primaryKey(),
    expenseId: integer("expenseId")
      .notNull()
      .references(() => expenses.id),
    groupMemberId: integer("groupMemberId")
      .notNull()
      .references(() => groupMembers.id),
    amountInCents: integer("amount_in_cents").notNull(),
    percentage: integer("percentage"),
    shares: integer("shares"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("expense_splits_expense_idx").on(table.expenseId)],
);

export const expensesRelations = relations(expenses, ({ many, one }) => ({
  group: one(groups, {
    fields: [expenses.groupId],
    references: [groups.id],
  }),
  paidByGroupMember: one(groupMembers, {
    fields: [expenses.paidByGroupMemberId],
    references: [groupMembers.id],
    relationName: "paidByGroupMember",
  }),
  createdByGroupMember: one(groupMembers, {
    fields: [expenses.createdByGroupMemberId],
    references: [groupMembers.id],
    relationName: "createdByGroupMember",
  }),
  expenseSplits: many(expenseSplits),
}));

export const expenseSplitsRelations = relations(expenseSplits, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseSplits.expenseId],
    references: [expenses.id],
  }),
  groupMember: one(groupMembers, {
    fields: [expenseSplits.groupMemberId],
    references: [groupMembers.id],
  }),
}));

export const pins = createTable(
  "pin",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    title: varchar("title", { length: MAX_PIN_TITLE_LENGTH }).notNull(),
    body: text("body").notNull(),
    icon: varchar("icon", { length: 64 }).$type<PinIcon>().notNull(),
    wifi: jsonb("wifi").$type<PinWifi>(),
    createdByGroupMemberId: integer("created_by_group_member_id").references(
      () => groupMembers.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("pin_group_idx").on(table.groupId)],
);

export const groupCategories = createTable(
  "group_categories",
  {
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 20 }).$type<CategoryRowKind>().notNull(),
    key: varchar("key", { length: 50 }).notNull(),
    parent: varchar("parent", { length: 50 }),
    name: varchar("name", { length: MAX_CATEGORY_NAME_LENGTH }),
    description: varchar("description", {
      length: MAX_CATEGORY_DESCRIPTION_LENGTH,
    }),
    icon: varchar("icon", { length: 50 }),
    color: varchar("color", { length: 20 }),
    hidden: boolean("hidden").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.groupId, table.kind, table.key] })],
);

export const itemisedYears = createTable(
  "itemised_year",
  {
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    data: jsonb("data").$type<ItemisedSnapshot>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.groupId, table.year] })],
);

export const itemisedGuesses = createTable(
  "itemised_guess",
  {
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    groupMemberId: integer("group_member_id")
      .notNull()
      .references(() => groupMembers.id, { onDelete: "cascade" }),
    question: varchar("question", { length: 16 })
      .$type<ItemisedQuestion>()
      .notNull(),
    value: integer("value").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.groupMemberId, table.year, table.question],
    }),
    index("itemised_guess_group_year_idx").on(table.groupId, table.year),
  ],
);

export const calendarItems = createTable(
  "calendar_item",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 16 }).$type<CalendarItemKind>().notNull(),
    title: varchar("title", { length: MAX_CALENDAR_TITLE_LENGTH }).notNull(),
    color: varchar("color", { length: 16 }).$type<CalendarColor>().notNull(),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }),
    startTime: time("start_time"),
    endTime: time("end_time"),
    days: integer("days").default(1).notNull(),
    timeZone: varchar("time_zone", { length: MAX_TIME_ZONE_LENGTH })
      .default(DEFAULT_TIME_ZONE)
      .notNull(),
    recurrence: jsonb("recurrence").$type<Recurrence>(),
    createdByGroupMemberId: integer("created_by_group_member_id").references(
      () => groupMembers.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("calendar_item_group_idx").on(table.groupId)],
);

export const calendarItemsRelations = relations(
  calendarItems,
  ({ one, many }) => ({
    group: one(groups, {
      fields: [calendarItems.groupId],
      references: [groups.id],
    }),
    members: many(calendarItemMembers),
    occurrences: many(calendarOccurrences),
  }),
);

export const calendarItemMembers = createTable(
  "calendar_item_member",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => calendarItems.id, { onDelete: "cascade" }),
    groupMemberId: integer("group_member_id")
      .notNull()
      .references(() => groupMembers.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.itemId, table.groupMemberId] })],
);

export const calendarItemMembersRelations = relations(
  calendarItemMembers,
  ({ one }) => ({
    item: one(calendarItems, {
      fields: [calendarItemMembers.itemId],
      references: [calendarItems.id],
    }),
    groupMember: one(groupMembers, {
      fields: [calendarItemMembers.groupMemberId],
      references: [groupMembers.id],
    }),
  }),
);

export const calendarOccurrences = createTable(
  "calendar_occurrence",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => calendarItems.id, { onDelete: "cascade" }),
    date: date("occurs_on", { mode: "string" }).notNull(),
    skipped: boolean("skipped").default(false).notNull(),
    completedByGroupMemberId: integer(
      "completed_by_group_member_id",
    ).references(() => groupMembers.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at"),
  },
  (table) => [primaryKey({ columns: [table.itemId, table.date] })],
);

export const calendarOccurrencesRelations = relations(
  calendarOccurrences,
  ({ one }) => ({
    item: one(calendarItems, {
      fields: [calendarOccurrences.itemId],
      references: [calendarItems.id],
    }),
    completedByGroupMember: one(groupMembers, {
      fields: [calendarOccurrences.completedByGroupMemberId],
      references: [groupMembers.id],
    }),
  }),
);
