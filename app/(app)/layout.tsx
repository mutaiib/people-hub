import { cookies, headers } from "next/headers";
import { ReloadOnRestore } from "@/components/reload-on-restore";
import { PHONE_COOKIE, startsAsPhone } from "@/components/shell/phone-first";
import { Shell } from "@/components/shell/shell";
import { requireUser } from "@/lib/auth/guard";
import { visibleSections } from "@/lib/domain/sections";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // A phone gets its top bar from the server, so nothing moves down when the page's script runs.
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const phoneFirst = startsAsPhone(cookieStore.get(PHONE_COOKIE)?.value, headerList.get("user-agent"), headerList.get("sec-ch-ua-mobile"));

  return (
    <Shell
      fullName={user.fullName}
      role={user.role}
      profileHref="/my-profile"
      sections={visibleSections(user)}
      phoneFirst={phoneFirst}
    >
      <ReloadOnRestore />
      {children}
    </Shell>
  );
}
