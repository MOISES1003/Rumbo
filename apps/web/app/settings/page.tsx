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
      <div className="mb-7">
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{messages.brand.name}</p>
        <h1>{copy.title}</h1>
        <p className="text-text-muted">{copy.description}</p>
      </div>

      <Card className="mb-7">
        <div className="mb-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <h2 className="m-0 mb-1.5">{dashboardCopy.profile}</h2>
            <p className="text-text-muted">{copy.profileDescription}</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/profile">
            {dashboardCopy.profile}
          </Link>
        </div>
      </Card>

      <Card className="mb-7">
        <div className="mb-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <h2 className="m-0 mb-1.5">{dashboardCopy.credentials}</h2>
            <p className="text-text-muted">{copy.credentialsDescription}</p>
            <p className="text-text-muted">{messages.credentials.disclaimer}</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/credentials">
            {dashboardCopy.credentials}
          </Link>
        </div>
      </Card>

      <Card className="mb-7">
        <div className="mb-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <h2 className="m-0 mb-1.5">{messages.credentials.exportData}</h2>
            <p className="text-text-muted">{copy.exportDescription}</p>
          </div>
          <a className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/api/account/export">
            {messages.credentials.exportData}
          </a>
        </div>
      </Card>

      <Card className="mb-7">
        <div className="mb-3 flex items-start justify-between gap-4 max-md:flex-col">
          <div>
            <h2 className="m-0 mb-1.5">{dashboardCopy.deleteAccount}</h2>
            <p className="text-text-muted">{copy.deleteDescription}</p>
          </div>
          <DeleteAccountButton label={dashboardCopy.deleteAccount} confirmation={dashboardCopy.deleteConfirmation} errorMessage={dashboardCopy.deleteError} />
        </div>
      </Card>
    </AppShell>
  );
}
