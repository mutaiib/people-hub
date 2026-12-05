import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { describeEntry } from "@/components/activity/describe";
import { LogFilters } from "@/components/activity/log-filters";
import { LogTable } from "@/components/activity/log-table";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listActivity, listLogActors, listLogPeople } from "@/lib/data/activity";
import { parseLogFilters } from "@/lib/domain/activity";
import { SECTIONS } from "@/lib/domain/sections";

// Activity log: /activity-log (contracts/routes.md, "Activity log"). Read only.

const section = SECTIONS.find(({ id }) => id === "activity_log")!;

export const metadata: Metadata = { title: section.label };

export default async function ActivityLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "activity_log" });
  if (!gate.ok) return <NoAccess />;
  const logGate = await authorize("activity_log.view", { kind: "none" });
  if (!logGate.ok) return <NoAccess />;

  const filters = parseLogFilters(await searchParams);
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const [log, actors, people] = await Promise.all([
    listActivity(logGate.grant, filters, timeZone),
    listLogActors(logGate.grant),
    listLogPeople(logGate.grant),
  ]);
  const entries = log.rows.map((row) => describeEntry(row, log.names, timeZone));

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={2}>
        <Heading level={1}>{ACTIVITY_TEXT.title}</Heading>
        <Text as="p">{ACTIVITY_TEXT.intro}</Text>
      </VStack>
      <LogFilters
        key={[filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].join(" ")}
        actors={actors}
        people={people}
        filters={filters}
      />
      <LogTable entries={entries} page={filters.page} hasOlder={log.hasOlder} filters={filters} />
    </VStack>
  );
}
