import { HStack } from "@astryxdesign/core/HStack";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Timestamp } from "@astryxdesign/core/Timestamp";
import { VStack } from "@astryxdesign/core/VStack";
import { WHATS_CHANGED_TEXT, changeSentence } from "@/components/home/text";
import { ListRows } from "@/components/ui/list-row";
import { SectionCard } from "@/components/ui/section-card";
import { HOME_TEXT } from "@/components/home/text";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listChanges } from "@/lib/data/home";
import { todayInZone } from "@/lib/domain/dates";

type Line = Awaited<ReturnType<typeof listChanges>>["lines"][number];

/** The small icon of each kind of change. */
const ICONS: Record<Line["kind"], AppIconName> = {
  leave_decided: "calendarCheck",
  request_no_manager: "inbox",
  your_checklist: "checklist",
  checklist_done: "check",
  joined_team: "userPlus",
  left_team: "userMinus",
  report_active: "check",
  person_added: "userPlus",
  person_exited: "userMinus",
};

/** Kinds that fold into one line when several happen on the same day. */
const FOLDS = new Set<Line["kind"]>(["person_added", "person_exited", "joined_team", "left_team", "report_active", "request_no_manager"]);

const SHOWN = 5;

type Row = { key: string; kind: Line["kind"]; text: string; href: string; at: string };

/** Same-day repeats of one kind become one line ("3 people added"), linking where the first did. */
function fold(lines: Line[], timeZone: string): Row[] {
  const rows: Row[] = [];
  const byKey = new Map<string, { row: Row; n: number }>();
  for (const line of lines) {
    const day = todayInZone(timeZone, new Date(line.at));
    const groupKey = `${line.kind} ${day}`;
    const found = FOLDS.has(line.kind) ? byKey.get(groupKey) : undefined;
    if (found) {
      found.n += 1;
      found.row.text = WHATS_CHANGED_TEXT.grouped[line.kind](found.n);
      found.row.href = line.kind === "request_no_manager" ? "/approvals" : line.kind === "report_active" ? "/onboarding" : "/people";
      continue;
    }
    const row = { key: line.logId, kind: line.kind, text: changeSentence(line), href: line.href, at: line.at };
    rows.push(row);
    if (FOLDS.has(line.kind)) byKey.set(groupKey, { row, n: 1 });
  }
  return rows;
}

/**
 * Home, "What's changed": this person's changes from the last 7 days, newest first. Each line has
 * an icon for its kind, one short sentence that links to the thing, and "12 min ago".
 */
export async function ChangesPart({ grant }: { grant: Grant }) {
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const { lines } = await listChanges(grant, todayInZone(timeZone, new Date()), timeZone);

  // Nothing changed: the card stays off Home rather than saying so.
  if (lines.length === 0) return null;

  const rows = fold(lines, timeZone).slice(0, SHOWN);

  return (
    <SectionCard title={HOME_TEXT.headings.changes}>
    <ListRows
      rows={rows.map((row) => ({
        key: row.key,
        start: <AppIcon name={ICONS[row.kind]} color="secondary" />,
        middle: (
          <VStack gap={0}>
            <Link href={row.href} isStandalone>
              {row.text}
            </Link>
          </VStack>
        ),
        end: (
          <HStack gap={1}>
            <Text type="supporting">
              <Timestamp value={row.at} format="relative_short" />
            </Text>
          </HStack>
        ),
      }))}
    />
    </SectionCard>
  );
}
