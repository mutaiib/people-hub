import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { loadNewHires, loadOffWeek, loadPendingCounts } from "@/app/(app)/_home/reads";
import { FIGURES_TEXT } from "@/components/home/text";
import { formatNumber } from "@/components/ui/format";
import { TextLink } from "@/components/ui/link";
import type { Grant } from "@/lib/auth/guard";

type Figure = {
  key: string;
  label: string;
  icon: AppIconName;
  value: number;
  note: string;
  /** Where the figure leads. Left out when the card or page it opens would have nothing to show. */
  href?: string;
  /** A second line that links on its own, such as "4 with managers". */
  extra?: { text: string; href: string };
};

type Grants = {
  approvals: Grant | null;
  onboarding: Grant | null;
  offWeek: Grant | null;
};

/**
 * HR Home's figures at a glance: waiting requests, onboarding, off this week. A figure links only
 * when what it opens has something to show. The numbers come from the same reads the parts below use.
 */
export async function FiguresPart({ grants, today }: { grants: Grants; today: string }) {
  const [counts, hires, offWeek] = await Promise.all([
    grants.approvals ? loadPendingCounts(grants.approvals) : null,
    grants.onboarding ? loadNewHires(grants.onboarding, today) : null,
    grants.offWeek ? loadOffWeek(grants.offWeek, today) : null,
  ]);

  const figures: Figure[] = [];
  if (counts) {
    const withManagers = counts.all - counts.mine;
    figures.push({
      key: "waiting",
      label: FIGURES_TEXT.waiting,
      icon: "inbox",
      value: counts.mine,
      note: FIGURES_TEXT.waitingNote,
      href: counts.mine > 0 ? "/approvals" : undefined,
      extra: withManagers > 0 ? { text: FIGURES_TEXT.withManagers(withManagers), href: "/approvals?show=all" } : undefined,
    });
  }
  if (hires) {
    const overdue = hires.filter((hire) => hire.progress.overdue > 0).length;
    figures.push({
      key: "onboarding",
      label: FIGURES_TEXT.onboarding,
      icon: "checklist",
      value: hires.length,
      note: FIGURES_TEXT.overdueNote(overdue),
      href: hires.length > 0 ? "/onboarding" : undefined,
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
      href: people > 0 ? "#off-this-week" : undefined,
    });
  }
  if (figures.length === 0) return null;

  return (
    <Grid columns={{ minWidth: 160, max: 3 }} gap={4}>
      {figures.map((figure) => (
        <Card key={figure.key} padding={4}>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <AppIcon name={figure.icon} color="secondary" />
              {figure.href ? <TextLink href={figure.href}>{figure.label}</TextLink> : <Text type="supporting">{figure.label}</Text>}
            </HStack>
            <Text size="2xl" weight="semibold" hasTabularNumbers>
              {formatNumber(figure.value)}
            </Text>
            <Text type="supporting">{figure.note}</Text>
            {figure.extra ? <TextLink href={figure.extra.href}>{figure.extra.text}</TextLink> : null}
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}
