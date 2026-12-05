import { Switch } from "@/components/ui/switch";
import { CALENDAR_TEXT } from "@/components/ui/text";

export type LeaveView = "default" | "calendar";

/** The view the address asks for: `?view=calendar`, or the page's default view. */
export function readView(value: string | string[] | undefined): LeaveView {
  return value === "calendar" ? "calendar" : "default";
}

/**
 * The one switch between a screen's default view of leave and its Calendar view (Story 11 check 33),
 * kept in the address as `?view=calendar`. The default view shows first.
 */
export function ViewSwitch({ defaultLabel, value }: { defaultLabel: string; value: LeaveView }) {
  return (
    <Switch
      label={CALENDAR_TEXT.viewLabel}
      param="view"
      defaultValue="default"
      value={value}
      size="sm"
      choices={[
        { value: "default", label: defaultLabel },
        { value: "calendar", label: CALENDAR_TEXT.calendar },
      ]}
    />
  );
}
