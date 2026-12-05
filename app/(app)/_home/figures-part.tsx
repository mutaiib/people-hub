import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import {
  loadHeadcount,
  loadNewHires,
  loadOffWeek,
  loadPending,
} from "@/app/(app)/_home/reads";
import { FIGURES_TEXT } from "@/components/home/text";
import { InlineBanner } from "@/components/ui/banner";
import { formatNumber } from "@/components/ui/format";
import type { Grant } from "@/lib/auth/guard";

type Figure = {
  key: string;
  label: string;
  icon: AppIconName;
  value: number;
  note: string;
  href: string;
};

type Grants = {
  approvals: Grant | null;
  onboarding: Grant | null;
  offWeek: Grant | null;
  company: Grant | null;
};

/**
 * HR Home's figures at a glance: waiting requests, onboarding, off this week, headcount. Each is a
 * card that opens its page. The numbers come from the same reads the parts below use.
 */
export async function FiguresPart({
  grants,
  today,
}: {
  grants: Grants;
  today: string;
}) {
  const [pending, hires, offWeek, headcount] = await Promise.all([
    grants.approvals ? loadPending(grants.approvals) : null,
    grants.onboarding ? loadNewHires(grants.onboarding, today) : null,
    grants.offWeek ? loadOffWeek(grants.offWeek, today) : null,
    grants.company ? loadHeadcount(grants.company) : null,
  ]);

  const figures: Figure[] = [];
  if (pending) {
    figures.push({
      key: "waiting",
      label: FIGURES_TEXT.waiting,
      icon: "inbox",
      value: pending.length,
      note: FIGURES_TEXT.waitingNote,
      href: "/approvals",
    });
  }
  const late = hires ? hires.filter((hire) => hire.progress.overdue > 0) : [];
  const overdue = late.length;
  if (hires) {
    figures.push({
      key: "onboarding",
      label: FIGURES_TEXT.onboarding,
      icon: "checklist",
      value: hires.length,
      note: FIGURES_TEXT.overdueNote(overdue),
      href: "/onboarding",
    });
  }
  if (offWeek) {
    const people = new Set(offWeek.rows.map((row) => row.employeeId)).size;
    figures.push({
      key: "off",
      label: FIGURES_TEXT.offWeek,
      icon: "calendar",
      value: people,
      note: FIGURES_TEXT.offNote,
      href: "#off-this-week",
    });
  }
  if (headcount) {
    figures.push({
      key: "headcount",
      label: FIGURES_TEXT.headcount,
      icon: "people",
      value: headcount.total,
      note: FIGURES_TEXT.departmentsNote(headcount.rows.length),
      href: "/people",
    });
  }
  if (figures.length === 0) return null;

  return (
    <VStack gap={4}>
      {late.length > 0 ? (
        <InlineBanner
          status="warning"
          title={FIGURES_TEXT.overdueBanner(late.length)}
          endContent={
            <Link href="/onboarding" isStandalone>
              {FIGURES_TEXT.seeOnboarding}
            </Link>
          }
        />
      ) : null}
      <Grid columns={{ minWidth: 160, max: 4 }} gap={4}>
        {figures.map((figure) => (
          <ClickableCard
            key={figure.key}
            label={`${figure.label}: ${figure.value}`}
            href={figure.href}
            padding={3}
          >
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <AppIcon name={figure.icon} color="secondary" />
                <Text type="supporting">{figure.label}</Text>
              </HStack>
              <Text size="2xl" weight="semibold" hasTabularNumbers>
                {formatNumber(figure.value)}
              </Text>
              <Text type="supporting">{figure.note}</Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
    </VStack>
  );
}
