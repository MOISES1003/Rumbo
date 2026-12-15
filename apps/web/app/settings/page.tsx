import { redirect } from "next/navigation";
import { Card } from "@rumbo/ui";
import Link from "next/link";
import messages from "../../messages/es.json";
import { AppShell } from "../../components/app-shell";
import { DeleteAccountButton } from "../../components/delete-account-button";
import { getCurrentSession } from "../../lib/session";

/** M11 settings hub (Server Component): composes profile, keys, export and account deletion. */
export default async function SettingsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");

  const copy = messages.settings;
  const dashboardCopy = messages.dashboard;

  return (
    <AppShell active="settings">
      <div className="modules-header">
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{messages.brand.name}</p>
        <h1>{copy.title}</h1>
        <p className="muted">{copy.description}</p>
      </div>

      <Card className="settings-section">
        <div className="settings-section-header">
          <div>
            <h2>{dashboardCopy.profile}</h2>
            <p className="muted">{copy.profileDescription}</p>
          </div>
          <Link className="button secondary" href="/profile">
            {dashboardCopy.profile}
          </Link>
        </div>
      </Card>

      <Card className="settings-section">
        <div className="settings-section-header">
          <div>
            <h2>{dashboardCopy.credentials}</h2>
            <p className="muted">{copy.credentialsDescription}</p>
            <p className="muted">{messages.credentials.disclaimer}</p>
          </div>
          <Link className="button secondary" href="/credentials">
            {dashboardCopy.credentials}
          </Link>
        </div>
      </Card>

      <Card className="settings-section">
        <div className="settings-section-header">
          <div>
            <h2>{messages.credentials.exportData}</h2>
            <p className="muted">{copy.exportDescription}</p>
          </div>
          <a className="button secondary" href="/api/account/export">
            {messages.credentials.exportData}
          </a>
        </div>
      </Card>

      <Card className="settings-section">
        <div className="settings-section-header">
          <div>
            <h2>{dashboardCopy.deleteAccount}</h2>
            <p className="muted">{copy.deleteDescription}</p>
          </div>
          <DeleteAccountButton label={dashboardCopy.deleteAccount} confirmation={dashboardCopy.deleteConfirmation} errorMessage={dashboardCopy.deleteError} />
        </div>
      </Card>
    </AppShell>
  );
}
