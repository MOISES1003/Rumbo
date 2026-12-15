import { redirect } from "next/navigation";
import Link from "next/link";
import messages from "../../messages/es.json";
import { AppShell } from "../../components/app-shell";
import { container } from "../../lib/container";
import { getCurrentSession } from "../../lib/session";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");

  const modulesResult = await container.studyModules().listByUserId(session.user.id);
  const modules = modulesResult.ok ? modulesResult.value : [];

  const continueResult = await container.studyModules().getContinueTopicForUser(session.user.id);
  const continueTopic = continueResult.ok ? continueResult.value : null;

  const dashboardCopy = messages.dashboard;
  const modulesCopy = messages.modules;

  return (
    <AppShell active="dashboard" showAdminLink={session.user.role === "admin"}>
        <header className="dashboard-header">
          <p className="muted">{dashboardCopy.welcome}</p>
          <h1>{dashboardCopy.title}</h1>
        </header>

        {continueTopic && (
          <section className="empty-card" style={{ marginBottom: "32px", borderColor: "var(--primary)" }}>
            <p className="mb-2 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{dashboardCopy.continue}</p>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.5rem" }}>{continueTopic.title}</h2>
            {continueTopic.module && <p className="muted" style={{ margin: "0 0 16px" }}>{continueTopic.module.title}</p>}
            <Link className="button dashboard-action" href={`/topics/${continueTopic.id}`} style={{ marginTop: 0 }}>
              {dashboardCopy.continueAction}
            </Link>
          </section>
        )}

        {modules.length === 0 ? (
          <section className="empty-card" aria-labelledby="empty-title">
            <h2 id="empty-title">{dashboardCopy.emptyTitle}</h2>
            <p className="muted">{dashboardCopy.emptyDescription}</p>
            <Link className="button dashboard-action" href="/modules">{modulesCopy.new}</Link>
          </section>
        ) : (
          <section className="module-grid" aria-label={modulesCopy.title}>
            {modules.map((module) => (
              <Link className={`module-card module-${module.color}`} href={`/modules/${module.id}`} key={module.id}>
                <div className="module-card-top">
                  <span className="module-icon" aria-hidden="true">{modulesCopy.icons[module.icon].slice(0, 1)}</span>
                  <span className="module-edit">{modulesCopy.edit}</span>
                </div>
                <h2>{module.title}</h2>
                {module.description && <p className="muted">{module.description}</p>}
                <p className="module-progress">
                  {module.topicCount ? modulesCopy.progress.replace("{completed}", String(module.completedTopicCount)).replace("{total}", String(module.topicCount)) : modulesCopy.noTopics}
                </p>
              </Link>
            ))}
          </section>
        )}
    </AppShell>
  );
}
