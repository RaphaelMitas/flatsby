"use client";

import { useTranslations } from "next-intl";

import { useGroupContext } from "~/app/_components/context/group-context";
import { PeekingCat } from "~/app/_components/peeking-cat";
import { season } from "~/app/_components/seasonal/season";
import { AnalyticsNotice } from "./analytics-notice";
import { GroupHeader } from "./group-header";
import { HomeRow } from "./home-card";
import { HomeSentences } from "./home-sentences";
import { InviteFlatmatesCard } from "./invite-flatmates-card";
import { ItemisedCard } from "./itemised-card";
import { PinboardCard } from "./pinboard-card";

export function HomeContent() {
  const t = useTranslations();
  const { currentGroup } = useGroupContext();

  return (
    <div className="mx-auto flex w-full max-w-prose flex-col gap-6 p-4">
      <GroupHeader />

      <AnalyticsNotice />

      {currentGroup && <ItemisedCard groupId={currentGroup.id} />}

      {currentGroup && (
        <HomeSentences key={currentGroup.id} groupId={currentGroup.id}>
          {(linksStatistics) => (
            <>
              <InviteFlatmatesCard />
              <div>
                {!season.HomeBackdrop && (
                  <PeekingCat
                    variant="home"
                    className="mr-8 ml-auto h-8 w-16"
                  />
                )}
                <PinboardCard groupId={currentGroup.id} />
                {linksStatistics && (
                  <HomeRow
                    groupId={currentGroup.id}
                    href="/home/statistics"
                    card="statistics"
                  >
                    {t("statistics.title")}
                  </HomeRow>
                )}
              </div>
            </>
          )}
        </HomeSentences>
      )}
    </div>
  );
}
