"use client";

import type { ApiResult } from "@flatsby/api";
import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleExclamationPoint, Trash, Upload } from "lucide-react";
import { useTranslations } from "next-intl";

import { translateIfKey } from "@flatsby/i18n/message-key";
import { Alert, AlertDescription, AlertTitle } from "@flatsby/ui/alert";
import { Button } from "@flatsby/ui/button";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import { AVATAR_EDGE, AVATAR_QUALITY } from "@flatsby/validators/avatar";

import { useTRPC } from "~/trpc/react";
import { squareJpegBase64 } from "~/utils/jpeg";

interface ProfilePhotoProps {
  name: string;
  image: string | null | undefined;
}

export function ProfilePhoto({ name, image }: ProfilePhotoProps) {
  const t = useTranslations();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();

  const fail = (message = "settings.profile.photoFailed") => {
    setPreview(undefined);
    setError(message);
  };

  const saved = (result: ApiResult<{ image: string | null }>) => {
    if (!result.success) {
      fail(result.error.message);
      return;
    }
    const { image } = result.data;
    queryClient.setQueryData(
      trpc.user.getCurrentUser.queryKey(),
      (user) => user && { ...user, image },
    );
    queryClient.setQueryData(
      trpc.user.getCurrentUserWithGroups.queryKey(),
      (current) =>
        current?.success && current.data.user
          ? {
              ...current,
              data: { ...current.data, user: { ...current.data.user, image } },
            }
          : current,
    );
    void queryClient.invalidateQueries();
  };

  const updateAvatar = useMutation(
    trpc.user.updateAvatar.mutationOptions({
      onSuccess: saved,
      onError: () => fail(),
    }),
  );
  const removeAvatar = useMutation(
    trpc.user.removeAvatar.mutationOptions({
      onSuccess: saved,
      onError: () => fail(),
    }),
  );
  const isPending = updateAvatar.isPending || removeAvatar.isPending;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    const imageBase64 = await squareJpegBase64(
      file,
      AVATAR_EDGE,
      AVATAR_QUALITY,
    ).catch(() => undefined);
    if (!imageBase64) {
      fail();
      return;
    }
    setPreview(`data:image/jpeg;base64,${imageBase64}`);
    updateAvatar.mutate({ imageBase64 });
  };

  const remove = () => {
    setError(undefined);
    setPreview(undefined);
    removeAvatar.mutate();
  };

  return (
    <>
      <div className="flex items-center gap-4">
        <div data-testid="profile-photo">
          <UserAvatar name={name} image={preview ?? image} size="2xl" />
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="profile-photo-input"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => fileInput.current?.click()}
        >
          <Upload className="mr-2 h-4 w-4" />
          {t("settings.profile.changePhoto")}
        </Button>
        {(preview ?? image) && (
          <Button
            variant="ghost"
            disabled={isPending}
            onClick={remove}
            data-testid="profile-photo-remove"
          >
            <Trash className="mr-2 h-4 w-4" />
            {t("settings.profile.removePhoto")}
          </Button>
        )}
      </div>
      {error && (
        <Alert variant="destructive">
          <CircleExclamationPoint className="h-4 w-4" />
          <AlertTitle>{t("common.error")}</AlertTitle>
          <AlertDescription>{translateIfKey(t, error)}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
