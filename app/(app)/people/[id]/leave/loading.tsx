import { Grid } from "@astryxdesign/core/Grid";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of a person's leave: back link, title, balances heading and year switch, cards and
// table rows.
export default function Loading() {
  return (
    <VStack gap={6} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <VStack gap={3}>
        <Skeleton width={180} height={20} />
        <Skeleton width={280} height={32} index={1} />
      </VStack>
      <VStack gap={3}>
        <Skeleton width={200} height={24} index={1} />
        <Skeleton width={120} height={20} index={1} />
        <Grid columns={{ minWidth: 220 }} gap={4}>
          {[2, 3, 4, 5].map((index) => (
            <Skeleton key={index} height={160} index={index} />
          ))}
        </Grid>
      </VStack>
      <VStack gap={2}>
        <Skeleton width={140} height={24} index={6} />
        {[7, 8, 9, 10].map((index) => (
          <Skeleton key={index} height={36} index={index} />
        ))}
      </VStack>
    </VStack>
  );
}
