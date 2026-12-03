import { Button } from "@astryxdesign/core/Button";
import { switchUser } from "@/app/sign-in/actions";

export function SwitchUserButton() {
  return (
    <form action={switchUser}>
      <Button type="submit" label="Switch user" />
    </form>
  );
}
