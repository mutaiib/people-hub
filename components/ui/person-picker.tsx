"use client";

import { HStack } from "@astryxdesign/core/HStack";
import { Selector, type SelectorOptionType } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { PersonAvatar } from "@/components/ui/person";
import { UI_TEXT } from "@/components/ui/text";

type Person = { id: string; label: string; detail?: string };

type Props = {
  label: string;
  /** The form name the chosen value posts under. */
  htmlName: string;
  /** The people to choose from. `label` is what shows, for example a name and a job title. */
  people: Person[];
  /** The same people in named groups, such as "Sample people" and "Added by HR". Wins over `people`. */
  groups?: { title: string; people: Person[] }[];
  /** Choices that come before the people, such as "Anyone" or "No manager". */
  leading?: { value: string; label: string }[];
  value: string;
  onChange: (next: string) => void;
  description?: string;
  placeholder?: string;
  status?: { type: "error"; message: string };
  width?: number | string;
  size?: "sm" | "md" | "lg";
  /** One dense line per person: a small avatar, the name, and the detail in grey. */
  hasAvatars?: boolean;
};

/** The one list for choosing a person: type part of a name to find them. */
export function PersonPicker({
  label,
  htmlName,
  people,
  groups,
  leading = [],
  value,
  onChange,
  description,
  placeholder,
  status,
  width,
  size,
  hasAvatars = false,
}: Props) {
  const toOption = ({ id, label: name, detail }: Person) => ({ value: id, label: name, description: hasAvatars ? undefined : detail });
  const all = groups ? groups.flatMap((group) => group.people) : people;
  const byId = new Map(all.map((person) => [person.id, person]));
  const options: SelectorOptionType[] = groups
    ? [...leading, ...groups.filter((group) => group.people.length > 0).map((group) => ({ type: "section" as const, title: group.title, options: group.people.map(toOption) }))]
    : [...leading, ...people.map(toOption)];

  const line = (id: string) => {
    const person = byId.get(id);
    if (!person) return null;
    return (
      <HStack gap={2} vAlign="center">
        <PersonAvatar name={person.label} size="xsm" />
        <Text>{person.label}</Text>
        {person.detail ? <Text type="supporting">{person.detail}</Text> : null}
      </HStack>
    );
  };

  return (
    <Selector
      label={label}
      description={description}
      placeholder={placeholder}
      htmlName={htmlName}
      options={options}
      value={value || undefined}
      onChange={(next) => onChange(next ?? "")}
      hasSearch
      searchPlaceholder={UI_TEXT.searchPerson}
      emptySearchText={UI_TEXT.noPersonFound}
      status={status}
      width={width}
      size={size}
      renderOption={hasAvatars ? (item) => line(item.value) ?? item.label : undefined}
      renderValue={hasAvatars ? (item) => line(item.value) ?? item.label : undefined}
    />
  );
}
