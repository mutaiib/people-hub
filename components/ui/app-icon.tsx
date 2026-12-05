"use client";

import { Icon } from "@astryxdesign/core/Icon";
import {
  ArrowLeft,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  ClipboardCheck,
  Clock,
  History,
  Inbox,
  Info,
  Laptop,
  MessageCircle,
  SearchX,
  SlidersHorizontal,
  TriangleAlert,
  UserMinus,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";

/**
 * The app's lucide icons by name. A server component passes the name, never the icon itself: an
 * icon is a function, and a function can't cross to the browser.
 */
const ICONS = {
  arrowLeft: ArrowLeft,
  briefcase: Briefcase,
  laptop: Laptop,
  user: UserRound,
  calendar: CalendarDays,
  calendarCheck: CalendarCheck,
  check: CircleCheck,
  chevronDown: ChevronDown,
  checklist: ClipboardCheck,
  clock: Clock,
  history: History,
  inbox: Inbox,
  info: Info,
  chat: MessageCircle,
  noResults: SearchX,
  settings: SlidersHorizontal,
  warning: TriangleAlert,
  userMinus: UserMinus,
  userPlus: UserPlus,
  people: Users,
  team: UsersRound,
} as const;

export type AppIconName = keyof typeof ICONS;

/** One lucide icon through the Astryx Icon, by name. Decorative unless `label` is given. */
export function AppIcon({
  name,
  size = "sm",
  color,
  label,
}: {
  name: AppIconName;
  size?: "xsm" | "sm" | "md" | "lg";
  color?: React.ComponentProps<typeof Icon>["color"];
  label?: string;
}) {
  return <Icon icon={ICONS[name]} size={size} color={color} label={label} />;
}
