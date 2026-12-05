"use client";

import { Selector } from "@astryxdesign/core/Selector";
import { UI_TEXT } from "@/components/ui/text";

type Props = {
  label: string;
  /** The form name the chosen value posts under. */
  htmlName: string;
  /** The people to choose from. `label` is what shows, for example a name and a job title. */
  people: { id: string; label: string }[];
  /** Choices that come before the people, such as "Anyone" or "No manager". */
  leading?: { value: string; label: string }[];
  value: string;
  onChange: (next: string) => void;
  description?: string;
  status?: { type: "error"; message: string };
  width?: number | string;
};

/** The one list for choosing a person: type part of a name to find them. */
export function PersonPicker({
  label,
  htmlName,
  people,
  leading = [],
  value,
  onChange,
  description,
  status,
  width,
}: Props) {
  return (
    <Selector
      label={label}
      description={description}
      htmlName={htmlName}
      options={[
        ...leading,
        ...people.map(({ id, label: name }) => ({ value: id, label: name })),
      ]}
      value={value}
      onChange={(next) => onChange(next ?? "")}
      hasSearch
      searchPlaceholder={UI_TEXT.searchPerson}
      emptySearchText={UI_TEXT.noPersonFound}
      status={status}
      width={width}
    />
  );
}
