import { z } from "zod/v4";

export const AVATAR_EDGE = 256;
export const AVATAR_QUALITY = 0.8;
export const AVATAR_MAX_BASE64 = 100_000;

export const updateAvatarInputSchema = z.object({
  imageBase64: z.base64().max(AVATAR_MAX_BASE64),
});
export type UpdateAvatarInput = z.infer<typeof updateAvatarInputSchema>;

export const avatarKeySchema = z.string().regex(/^[0-9a-f]{32}$/);
