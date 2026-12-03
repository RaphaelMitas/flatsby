import { keepShownYear } from "@flatsby/api/itemisedCache";
import { deviceTimeZone } from "@flatsby/validators/calendar";

import { trpc } from "~/utils/api";

export const itemisedOptions = (groupId: number) =>
  trpc.itemised.get.queryOptions(
    { groupId, timeZone: deviceTimeZone() },
    { structuralSharing: keepShownYear },
  );
