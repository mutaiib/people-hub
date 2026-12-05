import type { Metadata } from "next";
import { readMyTeam } from "@/app/(app)/my-team/team";
import { NoAccess } from "@/components/no-access";
import { TeamList } from "@/components/people/team-list";
import { MY_TEAM_TEXT } from "@/components/people/text";
import { Page } from "@/components/ui/page";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { SECTIONS } from "@/lib/domain/sections";

// My team: /my-team (006 Story 8 check 1). The asker's own direct reports, each Working or On leave
// today. can() lets in only a person with at least one direct report.

const section = SECTIONS.find(({ id }) => id === "my_team")!;

export const metadata: Metadata = { title: section.label };

export default async function MyTeamPage() {
  const gate = await authorize("section.view", { kind: "section", section: "my_team" });
  if (!gate.ok) return <NoAccess />;

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const rows = await readMyTeam(gate.grant, today);

  return (
    <Page title={section.label} help={MY_TEAM_TEXT.help}>
      <TeamList rows={rows} />
    </Page>
  );
}
