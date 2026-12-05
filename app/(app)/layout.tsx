import { ReloadOnRestore } from "@/components/reload-on-restore";
import { Shell } from "@/components/shell/shell";
import { requireUser } from "@/lib/auth/guard";
import { visibleSections } from "@/lib/domain/sections";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <Shell
      fullName={user.fullName}
      role={user.role}
      profileHref={`/people/${user.id}`}
      sections={visibleSections(user)}
    >
      <ReloadOnRestore />
      {children}
    </Shell>
  );
}
