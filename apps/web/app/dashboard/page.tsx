import { headers } from "next/headers";
import { redirect } from "next/navigation";
import messages from "../../messages/es.json";
import { auth } from "../../lib/auth";
import { LogoutButton } from "../../components/logout-button";
import { DeleteAccountButton } from "../../components/delete-account-button";
import { createStudyModuleService } from "@rumbo/core";
import { createStudyModuleRepository } from "../../lib/study-modules";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: headers() });
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");
  const modulesResult = await createStudyModuleService(createStudyModuleRepository()).listByUserId(session.user.id);
  const modules = modulesResult.ok ? modulesResult.value : [];

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <span className="brand">{messages.brand.name}</span>
        <nav>
          <a className="nav-item active" aria-current="page" href="/dashboard">{messages.dashboard.title}</a>
          <a className="nav-item" href="/modules">{messages.dashboard.emptyTitle}</a>
          <a className="nav-item" href="#progress">{messages.dashboard.progress}</a>
        </nav>
        <div className="sidebar-footer">
          <a className="nav-item" href="/profile">{messages.dashboard.profile}</a>
          <a className="nav-item" href="/credentials">{messages.dashboard.credentials}</a>
          <a className="nav-item" href="#settings">{messages.dashboard.settings}</a>
          <LogoutButton label={messages.dashboard.logout} />
          <DeleteAccountButton label={messages.dashboard.deleteAccount} confirmation={messages.dashboard.deleteConfirmation} errorMessage={messages.dashboard.deleteError} />
        </div>
      </aside>
      <div className="mobile-menu"><span className="brand">{messages.brand.name}</span></div>
      <main className="main-content">
        <header className="dashboard-header">
          <p className="muted">{messages.dashboard.welcome}</p>
          <h1>{messages.dashboard.title}</h1>
        </header>
        {modules.length === 0 ? <section className="empty-card" aria-labelledby="empty-title">
          <h2 id="empty-title">{messages.dashboard.emptyTitle}</h2>
          <p className="muted">{messages.dashboard.emptyDescription}</p>
          <a className="button dashboard-action" href="/modules">{messages.modules.new}</a>
        </section> : <section className="module-grid" aria-label={messages.modules.title}>{modules.map((module) => <a className={`module-card module-${module.color}`} href={`/modules#${module.id}`} key={module.id}><div className="module-card-top"><span className="module-icon" aria-hidden="true">{messages.modules.icons[module.icon].slice(0, 1)}</span><span className="module-edit">{messages.modules.edit}</span></div><h2>{module.title}</h2>{module.description && <p className="muted">{module.description}</p>}<p className="module-progress">{module.topicCount ? messages.modules.progress.replace("{completed}", String(module.completedTopicCount)).replace("{total}", String(module.topicCount)) : messages.modules.noTopics}</p></a>)}</section>}
      </main>
    </div>
  );
}
