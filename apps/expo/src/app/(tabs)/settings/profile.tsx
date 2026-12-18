import type { UpdateUserNameFormValues } from "@flatsby/validators/user";
import { useState } from "react";
import { View } from "react-native";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { resultMutation } from "@flatsby/api/resultMutation";
import { translateIfKey } from "@flatsby/i18n/message-key";
import { updateUserNameFormSchema } from "@flatsby/validators/user";

import type { PhotoChoice } from "~/components/ProfileSection";
import { PaypalHandleCard } from "~/components/PaypalHandleCard";
import { ProfileSection } from "~/components/ProfileSection";
import { TimedAlert } from "~/components/TimedAlert";
import { AppScrollView } from "~/lib/components/keyboard-aware-scroll-view";
import { Button } from "~/lib/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/lib/ui/card";
import { Form, FormField, useForm } from "~/lib/ui/form";
import { Input } from "~/lib/ui/input";
import { Label } from "~/lib/ui/label";
import { trpc } from "~/utils/api";
import { avatarBase64 } from "~/utils/jpeg-base64";
import { pickPicture } from "~/utils/pick-picture";

export default function ProfileScreen() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();

  const { data: user } = useSuspenseQuery(
    trpc.user.getCurrentUser.queryOptions(),
  );

  const showAvatar = (image: string | null) => {
    queryClient.setQueryData(trpc.user.getCurrentUser.queryKey(), (old) =>
      old ? { ...old, image } : old,
    );
    queryClient.setQueryData(
      trpc.user.getCurrentUserWithGroups.queryKey(),
      (old) =>
        old?.success && old.data.user
          ? { ...old, data: { ...old.data, user: { ...old.data.user, image } } }
          : old,
    );
    void queryClient.invalidateQueries();
  };

  const failPhoto = (message?: string) => {
    setPreview(undefined);
    setPhotoError(message ?? t("settings.profile.photoFailed"));
  };

  const updateAvatar = useMutation(
    trpc.user.updateAvatar.mutationOptions(
      resultMutation({
        onSuccess: ({ image }) => showAvatar(image),
        onFailure: failPhoto,
      }),
    ),
  );

  const removeAvatar = useMutation(
    trpc.user.removeAvatar.mutationOptions(
      resultMutation({
        onSuccess: ({ image }) => {
          setPreview(undefined);
          showAvatar(image);
        },
        onFailure: failPhoto,
      }),
    ),
  );

  const choosePhoto = async (choice: PhotoChoice) => {
    setPhotoError(undefined);
    if (choice === "remove") {
      removeAvatar.mutate();
      return;
    }
    const asset = await pickPicture(choice, { square: true });
    if (asset === "denied") {
      setPhotoError(t("settings.profile.cameraDenied"));
      return;
    }
    if (!asset) return;
    const imageBase64 = await avatarBase64(asset.uri).catch(() => undefined);
    if (!imageBase64) {
      failPhoto();
      return;
    }
    setPreview(`data:image/jpeg;base64,${imageBase64}`);
    updateAvatar.mutate({ imageBase64 });
  };

  const onUpdateUserNameError = (errorMessage: string) => {
    form.setError("name", {
      message: errorMessage,
    });
  };

  const updateUserNameMutation = useMutation(
    trpc.user.updateUserName.mutationOptions({
      onSuccess: (data) => {
        if (!data.success) {
          onUpdateUserNameError(data.error.message);
          return;
        }

        void queryClient.invalidateQueries(
          trpc.user.getCurrentUser.queryOptions(),
        );

        setShowSuccessMessage(true);
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 3000);
      },
      onError: (err) => {
        onUpdateUserNameError(err.message);
      },
    }),
  );

  const form = useForm({
    schema: updateUserNameFormSchema,
    defaultValues: {
      name: user.name,
    },
  });

  const handleSubmit = (values: UpdateUserNameFormValues) => {
    const newName = values.name;
    if (!newName) return;
    updateUserNameMutation.mutate({ name: newName });
  };

  return (
    <AppScrollView contentContainerClassName="gap-4 p-4">
      <ProfileSection
        name={user.name}
        subtitle={user.email}
        image={preview ?? user.image}
        fallbackText={user.name.substring(0, 2).toUpperCase()}
        photoPending={updateAvatar.isPending || removeAvatar.isPending}
        onChoosePhoto={(choice) => void choosePhoto(choice)}
      />

      {photoError && (
        <TimedAlert
          variant="destructive"
          title={t("common.error")}
          description={translateIfKey(t, photoError)}
          onDismiss={() => setPhotoError(undefined)}
        />
      )}

      <Card className="gap-4">
        <CardHeader>
          <CardTitle>{t("settings.profile.displayName")}</CardTitle>
          <CardDescription>
            {t("settings.profile.displayNameDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <View className="gap-4">
              <View>
                <Label htmlFor="name" className="mb-2">
                  {t("settings.profile.userName")}
                </Label>
                <FormField
                  name="name"
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      placeholder={t("settings.profile.namePlaceholder")}
                      className="w-full"
                      error={!!form.formState.errors.name}
                    />
                  )}
                />
              </View>

              <Button
                icon={form.formState.isSubmitting ? "loader" : "save"}
                disabled={form.formState.isSubmitting}
                title={
                  form.formState.isSubmitting
                    ? t("common.saving")
                    : t("settings.profile.saveChanges")
                }
                onPress={form.handleSubmit(handleSubmit)}
                className="w-full"
              />
            </View>
          </Form>

          {form.formState.errors.name && (
            <TimedAlert
              variant="destructive"
              title={t("common.error")}
              description={translateIfKey(
                t,
                form.formState.errors.name.message ?? "",
              )}
            />
          )}

          {showSuccessMessage && (
            <TimedAlert
              variant="success"
              title={t("settings.profile.success")}
              description={t("settings.profile.nameUpdated")}
            />
          )}
        </CardContent>
      </Card>

      <PaypalHandleCard />
    </AppScrollView>
  );
}
