import { eq } from "@flatsby/db";
import { db } from "@flatsby/db/client";
import { userAvatars } from "@flatsby/db/schema";
import { avatarKeySchema } from "@flatsby/validators/avatar";

const notFound = () =>
  new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const key = avatarKeySchema.safeParse((await params).key);
  if (!key.success) return notFound();

  const avatar = await db.query.userAvatars.findFirst({
    where: eq(userAvatars.key, key.data),
    columns: { jpeg: true },
  });
  if (!avatar) return notFound();

  return new Response(new Uint8Array(avatar.jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
