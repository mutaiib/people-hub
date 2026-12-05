import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { WHATS_CHANGED_TEXT, changeSentence, changesShown } from "@/components/home/text";
import { formatDateTime } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listChanges } from "@/lib/data/home";
import { todayInZone } from "@/lib/domain/dates";

/**
 * Home, "What's changed": this person's changes from the last 7 days, newest first. Each line is a
 * sentence, when it happened, and a link to where to act or look.
 */
export async function ChangesPart({ grant }: { grant: Grant }) {
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const { lines, total } = await listChanges(grant, todayInZone(timeZone, new Date()), timeZone);

  if (lines.length === 0) return <EmptyList title={WHATS_CHANGED_TEXT.empty} why={WHATS_CHANGED_TEXT.emptyWhy} />;

  const more = changesShown(lines.length, total);

  return (
    <VStack gap={2}>
      <List hasDividers edge="flush">
        {lines.map((line) => (
          <ListItem
            key={line.logId}
            align="first-line"
            label={
              <Link href={line.href} hasUnderline>
                {changeSentence(line)}
              </Link>
            }
            description={
              <Text type="supporting">
                <time dateTime={line.at}>{formatDateTime(line.at, timeZone)}</time>
              </Text>
            }
          />
        ))}
      </List>
      {more ? <Text type="supporting">{more}</Text> : null}
    </VStack>
  );
}
