import { redirect } from "next/navigation";
import { AppShell } from "../../components/app-shell";
import { StudyModulesScreen } from "../../features/study-modules/components/study-modules-screen";
import { container } from "../../lib/container";
import { getCurrentSession } from "../../lib/session";

/**
 * M4 list page (Server Component): session guard + initial data via core,
 * then composes the client screen. No fetch logic lives here.
 */
export default async function ModulesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");

  const result = await container.studyModules().listByUserId(session.user.id);

  return (
    <AppShell active="modules">
      <StudyModulesScreen initialModules={result.ok ? result.value : undefined} />
    </AppShell>
  );
}
