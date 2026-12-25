import type { NotificationPermissionsStatus } from "expo-notifications";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";
import { useFocusEffect } from "expo-router";
import { useTranslations } from "use-intl";

import { Switch } from "~/lib/ui/switch";
import {
  useReminderChoice,
  useReminderSwitch,
} from "~/utils/evening-reminders";
import { SettingsItem } from "./SettingsItem";

export function EveningReminderItem() {
  const t = useTranslations("settings.items");
  const choice = useReminderChoice();
  const { enable, disable } = useReminderSwitch("settings");
  const [permission, setPermission] =
    useState<NotificationPermissionsStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      const read = () => {
        Notifications.getPermissionsAsync()
          .then(setPermission)
          .catch(console.error);
      };
      read();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") read();
      });
      return () => subscription.remove();
    }, []),
  );

  const blocked =
    permission?.granted === false &&
    (choice === "on" || !permission.canAskAgain);
  const checked = choice === "on" && permission?.granted === true;
  const toggle = () => {
    if (checked) disable();
    else enable().then(setPermission).catch(console.error);
  };

  return (
    <SettingsItem
      testID="settings-evening-reminder"
      title={t("eveningReminder")}
      subtitle={blocked ? t("eveningReminderBlocked") : undefined}
      iconName={blocked ? "bell-off" : "bell"}
      onPress={toggle}
      rightContent={<Switch checked={checked} onCheckedChange={toggle} />}
    />
  );
}
