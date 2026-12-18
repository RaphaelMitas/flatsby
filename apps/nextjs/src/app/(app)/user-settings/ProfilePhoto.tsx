"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleExclamationPoint, Trash, Upload } from "lucide-react";
import { useTranslations } from "next-intl";

import { avatarMutation } from "@flatsby/api/userCache";
import { translateIfKey } from "@flatsby/i18n/message-key";
import { Alert, AlertDescription, AlertTitle } from "@flatsby/ui/alert";
import { Button } from "@flatsby/ui/button";
import { UserAvatar } from "@flatsby/ui/user-avatar";
import { AVATAR_EDGE, AVATAR_QUALITY } from "@flatsby/validators/avatar";

import { useTRPC } from "~/trpc/react";
import { jpegBase64 } from "~/utils/jpeg";

interface ProfilePhotoProps {
  name: string;
  image: string | null | undefined;
}

export function ProfilePhoto({ name, image }: ProfilePhotoProps) {
  const t = useTranslations();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>();
  const [error, setError] = useState<string>();
  const shown = preview === undefined ? image : preview;

  const fail = (message = "settings.profile.photoFailed") => {
    setPreview(undefined);
    setError(message);
  };

  const avatarOptions = avatarMutation(
    queryClient,
    trpc.user.getCurrentUser.queryKey(),
    trpc.user.getCurrentUserWithGroups.queryKey(),
    { onFailure: fail },
  );
  const updateAvatar = useMutation(
    trpc.user.updateAvatar.mutationOptions(avatarOptions),
  );
  const removeAvatar = useMutation(
    trpc.user.removeAvatar.mutationOptions(avatarOptions),
  );
  const isPending = updateAvatar.isPending || removeAvatar.isPending;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    const imageBase64 = await jpegBase64(file, AVATAR_EDGE, AVATAR_QUALITY, {
      square: true,
    }).catch(() => undefined);
    if (!imageBase64) {
      fail();
      return;
    }
    setPreview(`data:image/jpeg;base64,${imageBase64}`);
    updateAvatar.mutate({ imageBase64 });
  };

  const remove = () => {
    setError(undefined);
    setPreview(null);
    removeAvatar.mutate();
  };

  return (
    <>
      <div className="flex items-center gap-4">
        <div data-testid="profile-photo">
          <UserAvatar name={name} image={shown} size="2xl" />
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
        {shown && (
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
