import { redirect } from "next/navigation";
import { CredentialsScreen } from "../../features/credentials/components/credentials-screen";
import { container } from "../../lib/container";
import { getCurrentSession } from "../../lib/session";

/** M3 key vault page (Server Component): guard + initial metadata via core. Only last4 leaves the server. */
export default async function CredentialsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");

  const records = await container.credentials().listForUser(session.user.id);
  const initialCredentials = records.map((record) => ({
    id: record.id,
    provider: record.provider,
    last4: record.last4,
    status: record.status,
    lastCheckedAt: record.lastCheckedAt?.toISOString() ?? null,
  }));

  return <CredentialsScreen initialCredentials={initialCredentials} />;
}
