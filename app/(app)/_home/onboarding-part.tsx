import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOME_ONBOARDING_TEXT, onboardingCount } from "@/components/home/text";
import { NewHiresTable } from "@/components/onboarding/new-hires-table";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listNewHires } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";

/** Home, "Onboarding in progress": the same table HR sees on Onboarding. */
export async function OnboardingPart({ grant }: { grant: Grant }) {
  const rows = await listNewHires(grant, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));

  return (
    <VStack gap={3}>
      {rows.length > 0 ? <Text as="p">{onboardingCount(rows.length)}</Text> : null}
      <NewHiresTable rows={rows} showManager emptyText={HOME_ONBOARDING_TEXT.empty} />
      <Link href="/onboarding" isStandalone hasUnderline>
        {HOME_ONBOARDING_TEXT.open}
      </Link>
    </VStack>
  );
}
