import type { BottomSheetModal } from "@expo/ui/community/bottom-sheet";
import { useRef } from "react";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { PictureSource } from "~/utils/pick-picture";
import { OptionRow } from "~/components/OptionRow";
import { Avatar, AvatarFallback, AvatarImage } from "~/lib/ui/avatar";
import { Button } from "~/lib/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/lib/ui/card";
import { SheetModal } from "~/lib/ui/sheet-modal";

export type PhotoChoice = PictureSource | "remove";

interface ProfileSectionProps {
  name: string;
  subtitle?: string;
  image?: string | null;
  fallbackText: string;
  photoPending?: boolean;
  onChoosePhoto?: (choice: PhotoChoice) => void;
}

export function ProfileSection({
  name,
  subtitle,
  image,
  fallbackText,
  photoPending = false,
  onChoosePhoto,
}: ProfileSectionProps) {
  const t = useTranslations("settings.profile");
  const sheet = useRef<BottomSheetModal>(null);
  const chosen = useRef<PhotoChoice | null>(null);

  const choose = (choice: PhotoChoice) => {
    chosen.current = choice;
    sheet.current?.dismiss();
  };

  return (
    <>
      <Card>
        <CardHeader>
          <View className="items-center gap-2">
            <Avatar>
              <AvatarImage
                src={image ?? undefined}
                alt={t("avatarAlt", { name })}
              />
              <AvatarFallback className="text-muted-foreground text-xl">
                {fallbackText}
              </AvatarFallback>
            </Avatar>
            <CardTitle>{name}</CardTitle>
            {subtitle && <CardDescription>{subtitle}</CardDescription>}
          </View>
        </CardHeader>
        {onChoosePhoto && (
          <CardContent>
            <Button
              testID="profile-photo-change"
              disabled={photoPending}
              variant="outline"
              icon={photoPending ? "loader" : "upload"}
              title={t("changePhoto")}
              className="w-full"
              onPress={() => sheet.current?.present()}
            />
          </CardContent>
        )}
      </Card>

      {onChoosePhoto && (
        <SheetModal
          ref={sheet}
          onDismiss={() => {
            const choice = chosen.current;
            chosen.current = null;
            if (choice) onChoosePhoto(choice);
          }}
        >
          <View className="gap-3 px-4 pb-10">
            <Text className="text-foreground text-lg font-semibold">
              {t("changePhoto")}
            </Text>
            <OptionRow
              testID="profile-photo-camera"
              icon="camera"
              title={t("takePhoto")}
              onPress={() => choose("camera")}
            />
            <OptionRow
              testID="profile-photo-library"
              icon="image"
              title={t("choosePhoto")}
              onPress={() => choose("library")}
            />
            {image && (
              <OptionRow
                testID="profile-photo-remove"
                icon="trash-2"
                title={t("removePhoto")}
                onPress={() => choose("remove")}
              />
            )}
          </View>
        </SheetModal>
      )}
    </>
  );
}
