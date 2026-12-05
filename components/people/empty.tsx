"use client";

import { EmptyList } from "@/components/ui/states";

/** An empty People list: a small people icon and one line. A client part, so the icon can cross from a server page. */
export function PeopleEmpty({ title }: { title: string }) {
  return <EmptyList title={title} icon="people" />;
}
