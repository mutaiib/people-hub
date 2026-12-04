import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";

type Props = { basePath: string; year: number; thisYear: number; nextYear: number };

/** This year and next year, side by side. The one in use is marked as current. */
export function YearSwitch({ basePath, year, thisYear, nextYear }: Props) {
  const choices = [
    { value: thisYear, href: basePath },
    { value: nextYear, href: `${basePath}?year=${nextYear}` },
  ];
  return (
    <HStack gap={4}>
      {choices.map(({ value, href }) => {
        const isCurrent = value === year;
        return (
          // The current year is bold and not underlined, so it reads without colour.
          <Link
            key={value}
            href={href}
            isStandalone
            hasUnderline={!isCurrent}
            weight={isCurrent ? "bold" : "normal"}
            aria-current={isCurrent ? "page" : undefined}
          >
            {value}
          </Link>
        );
      })}
    </HStack>
  );
}
