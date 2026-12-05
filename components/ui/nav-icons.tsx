// The menu icons: one lucide line icon per section, drawn through the Astryx Icon.

import { Icon } from "@astryxdesign/core/Icon";
import {
  CalendarDays,
  ClipboardCheck,
  History,
  House,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  SlidersHorizontal,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { SectionId } from "@/lib/types";

const ICONS: Record<SectionId | "dashboard", LucideIcon> = {
  home: House,
  dashboard: LayoutDashboard,
  my_leave: CalendarDays,
  assistant: MessageCircle,
  approvals: Inbox,
  my_team: UsersRound,
  people: Users,
  onboarding: ClipboardCheck,
  leave_settings: SlidersHorizontal,
  activity_log: History,
};

/** The icon of one menu section, as an element the menu item takes. */
export function navIcon(id: SectionId): React.ReactNode {
  return <Icon icon={ICONS[id]} size="sm" />;
}
