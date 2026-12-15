import { redirect } from "next/navigation";
import Link from "next/link";
import messages from "../../messages/es.json";
import { AppShell } from "../../components/app-shell";
import { container } from "../../lib/container";
import { getCurrentSession } from "../../lib/session";
import { MODULE_BORDER_COLORS } from "../../features/study-modules/components/study-module-card";

const primaryLinkClasses =
  "inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong";
const emptyCardClasses = "rounded-panel border border-border bg-surface p-[clamp(24px,5vw,48px)]";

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
        <header className="mb-8">
          <p className="text-text-muted">{dashboardCopy.welcome}</p>
          <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{dashboardCopy.title}</h1>
        </header>

        {continueTopic && (
          <section className={`${emptyCardClasses} mb-8 border-primary`}>
            <p className="mb-2 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{dashboardCopy.continue}</p>
            <h2 className="m-0 mb-2 text-2xl">{continueTopic.title}</h2>
            {continueTopic.module && <p className="m-0 mb-4 text-text-muted">{continueTopic.module.title}</p>}
            <Link className={primaryLinkClasses} href={`/topics/${continueTopic.id}`}>
              {dashboardCopy.continueAction}
            </Link>
          </section>
        )}

        {modules.length === 0 ? (
          <section className={emptyCardClasses} aria-labelledby="empty-title">
            <h2 id="empty-title">{dashboardCopy.emptyTitle}</h2>
            <p className="text-text-muted">{dashboardCopy.emptyDescription}</p>
            <Link className={`${primaryLinkClasses} mt-5`} href="/modules">{modulesCopy.new}</Link>
          </section>
        ) : (
          <section className="grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]" aria-label={modulesCopy.title}>
            {modules.map((module) => (
              <Link
                className="grid gap-3 rounded-panel border border-border bg-surface p-[22px] shadow-raised"
                style={{ borderTopWidth: 5, borderTopColor: MODULE_BORDER_COLORS[module.color] }}
                href={`/modules/${module.id}`}
                key={module.id}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-[38px] place-items-center rounded-[10px] bg-primary font-extrabold text-white" aria-hidden="true">{modulesCopy.icons[module.icon].slice(0, 1)}</span>
                  <span className="font-bold text-primary-strong">{modulesCopy.edit}</span>
                </div>
                <h2 className="m-0">{module.title}</h2>
                {module.description && <p className="m-0 text-text-muted">{module.description}</p>}
                <p className="m-0 text-[0.9rem] text-text-muted">
                  {module.topicCount ? modulesCopy.progress.replace("{completed}", String(module.completedTopicCount)).replace("{total}", String(module.topicCount)) : modulesCopy.noTopics}
                </p>
              </Link>
            ))}
          </section>
        )}
    </AppShell>
  );
}
