import { redirect } from "next/navigation";
import { ProfileScreen } from "../../features/profile/components/profile-screen";
import { container } from "../../lib/container";
import { getCurrentSession } from "../../lib/session";

/** M2 profile page (Server Component): session guard + initial data via core. */
export default async function ProfilePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");

  const result = await container.profile().getByUserId(session.user.id);

  return <ProfileScreen initialProfile={result.ok ? result.value : undefined} />;
}
