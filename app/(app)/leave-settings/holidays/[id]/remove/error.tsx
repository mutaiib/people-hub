"use client";

// An unexpected failure on this form page shows the app's "Something went wrong" screen, not the
// section's "We can't load" one (003 contracts/routes.md "Error screens of the form and confirm pages").
import SectionError from "@/app/(app)/error";

export default function FormPageError(props: Parameters<typeof SectionError>[0]) {
  return <SectionError {...props} />;
}
