"use client";

// An unexpected failure on this form page shows the app's "Something went wrong" screen, not the
// directory's or the profile's (contracts/routes.md "Addresses"; amendment B5).
import SectionError from "@/app/(app)/error";

export default function FormPageError(props: Parameters<typeof SectionError>[0]) {
  return <SectionError {...props} />;
}
