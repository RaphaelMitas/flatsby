import { initAuth } from "@flatsby/auth";
import { db } from "@flatsby/db/client";

import type { createTRPCContext } from "../trpc";

const now = new Date();

export const testUser = {
  id: "user-1",
  // i18n-ignore: test fixture, never shown to a user
  name: "Test User",
  email: "test@example.com",
  emailVerified: true,
  createdAt: now,
  updatedAt: now,
  analyticsOptOut: false,
};

export const legacyExpoHeaders = () =>
  new Headers({ "x-trpc-source": "expo-react" });

export const capableExpoHeaders = () =>
  new Headers({
    "x-trpc-source": "expo-react",
    "x-flatsby-capabilities": "push, categories",
  });

export const subcategoryExpoHeaders = () =>
  new Headers({
    "x-trpc-source": "expo-react",
    "x-flatsby-capabilities": "categories,subcategories",
  });

const notSetUp = () => {
  throw new Error("testContext has no stand-in for this service");
};

export const testContext = (
  user: typeof testUser | null,
  headers = new Headers(),
): Awaited<ReturnType<typeof createTRPCContext>> => ({
  authApi: initAuth({
    baseUrl: "http://localhost:3000",
    productionUrl: "http://localhost:3000",
    secret: "test-secret-that-is-long-enough-for-better-auth",
    nodeEnv: "test",
    googleClientId: "",
    googleClientSecret: "",
    appleServiceId: "",
    appleBundleId: "",
    applePrivateKey: "",
    appleTeamId: "",
    appleKeyId: "",
    appleClientSecret: "",
    trustedOrigins: [],
    sendSignInCode: async () => undefined,
  }).api,
  headers,
  session: user && {
    session: {
      id: "session-1",
      token: "token-1",
      userId: user.id,
      expiresAt: now,
      createdAt: now,
      updatedAt: now,
    },
    user,
  },
  authMs: 0,
  db,
  locale: "en",
  requestId: "request-1",
  scanReceipt: notSetUp,
  avatarStore: { put: notSetUp, remove: notSetUp },
});
