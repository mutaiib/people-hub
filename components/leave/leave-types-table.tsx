import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { LABELS } from "@/components/leave/text";
import { SETTINGS_TEXT } from "@/components/leave/settings-text";
import { DataList } from "@/components/ui/data-list";
import { formatNumber } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";

type Row = { id: string; name: string; daysPerYear: number | null; isPaid: boolean; isActive: boolean };

/** The leave types, with the two things HR does to them. */
export function LeaveTypesTable({ types }: { types: Row[] }) {
  const { typeColumns: columns } = SETTINGS_TEXT;

  return (
    <VStack gap={3}>
      {/* Top right, where Add holiday sits on its tab (Story 12 check 31). */}
      <HStack gap={3} wrap="wrap" hAlign="end">
        <Button label={SETTINGS_TEXT.addTypeButton} href="/leave-settings/types/new" variant="primary" />
      </HStack>
      {types.length === 0 ? (
        <EmptyList title={SETTINGS_TEXT.noTypes} icon="calendar" />
      ) : (
        <DataList
          inCard
          caption={SETTINGS_TEXT.typesCaption}
          columns={[
            { key: "name", label: columns.name, isMain: true },
            { key: "days", label: columns.daysPerYear, align: "end" },
            { key: "paid", label: columns.paid },
            { key: "status", label: columns.status },
          ]}
          rows={types}
          rowKey={(type) => type.id}
          // On a phone: the name with Edit at its right, then "18 days a year · Paid · Active".
          phone={{
            line: (type) =>
              [type.daysPerYear === null ? LABELS.noLimit : SETTINGS_TEXT.daysPerYearLine(formatNumber(type.daysPerYear)), type.isPaid ? LABELS.paid : LABELS.unpaid, type.isActive ? LABELS.active : LABELS.off].join(" · "),
            end: (type) => <Button label={SETTINGS_TEXT.edit} aria-label={SETTINGS_TEXT.editLabel(type.name)} href={`/leave-settings/types/${type.id}/edit`} variant="ghost" size="sm" />,
            action: null,
          }}
          renderCell={(type, key) => {
            switch (key) {
              case "name":
                return type.name;
              case "days":
                return type.daysPerYear === null ? LABELS.noLimit : formatNumber(type.daysPerYear);
              case "paid":
                return type.isPaid ? LABELS.paid : LABELS.unpaid;
              default:
                return type.isActive ? LABELS.active : LABELS.off;
            }
          }}
          rowAction={(type) => (
            <Button label={SETTINGS_TEXT.edit} aria-label={SETTINGS_TEXT.editLabel(type.name)} href={`/leave-settings/types/${type.id}/edit`} variant="ghost" size="sm" />
          )}
        />
      )}
      <Text as="p" type="supporting">
        {SETTINGS_TEXT.typesNote}
      </Text>
    </VStack>
  );
}
