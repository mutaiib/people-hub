"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { switchUser } from "@/app/sign-in/actions";

export function SwitchUserButton() {
  return (
    <form action={switchUser}>
      <Submit />
    </form>
  );
}

// Inside the form, so it can tell when the form is being sent.
function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" label="Switch user" isLoading={pending} />;
}
