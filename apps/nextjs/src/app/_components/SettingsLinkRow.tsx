import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Card } from "@flatsby/ui/card";

export function SettingsLinkRow(props: {
  href: string;
  testId: string;
  leading: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <Card>
      <Link
        href={props.href}
        data-testid={props.testId}
        className="hover:bg-muted/50 flex items-center gap-3 rounded-xl p-6 transition-colors"
      >
        {props.leading}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{props.title}</span>
          {props.subtitle && (
            <span className="text-muted-foreground text-sm">
              {props.subtitle}
            </span>
          )}
        </span>
        <ChevronRight className="text-muted-foreground size-4" />
      </Link>
    </Card>
  );
}
