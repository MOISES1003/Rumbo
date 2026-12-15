import { redirect } from "next/navigation";
import Link from "next/link";
import messages from "../../../messages/es.json";
import { AppShell } from "../../../components/app-shell";
import { container } from "../../../lib/container";
import { getCurrentSession } from "../../../lib/session";

/** Module detail (Server Component): module + topic tree via core services (spec M8 map). */
export default async function ModuleDetailPage({ params }: { params: { moduleId: string } }) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.user.status === "suspended") redirect("/");
  if (!session.user.onboardingCompleted) redirect("/onboarding");

  const moduleResult = await container.studyModules().getForUser(session.user.id, params.moduleId);
  if (!moduleResult.ok || moduleResult.value.archivedAt) redirect("/dashboard");
  const module = moduleResult.value;

  const treeResult = await container.topics().getTopicTreeForUser(session.user.id, params.moduleId);
  const rootTopics = treeResult.ok ? treeResult.value : [];
  const totalSubtopics = rootTopics.reduce((total, root) => total + root.children.length, 0);
  const completedSubtopics = rootTopics.reduce(
    (total, root) => total + root.children.filter((child) => child.status === "completed").length,
    0,
  );
  const progressPercent = totalSubtopics > 0 ? Math.round((completedSubtopics / totalSubtopics) * 100) : 0;

  const copy = messages.modules;

  return (
    <AppShell active="modules" showAdminLink={session.user.role === "admin"}>
      <div className="modules-header">
        <p className="eyebrow">{module.title}</p>
        <div className="modules-title-row">
          <div>
            <h1>{module.title}</h1>
            {module.description && <p className="muted">{module.description}</p>}
            {module.objective && (
              <p className="muted">
                <strong>{copy.objectiveField}:</strong> {module.objective}
              </p>
            )}
          </div>
          <Link className="button" href={`/modules/${module.id}/topics/new`}>
            {messages.topics.title}
          </Link>
        </div>
      </div>

      <section className="empty-card" style={{ marginBottom: "28px" }}>
        <h2 style={{ marginBottom: "8px", fontSize: "1.1rem" }}>
          {copy.progress.replace("{completed}", String(completedSubtopics)).replace("{total}", String(totalSubtopics))} ({progressPercent}%)
        </h2>
        <div style={{ width: "100%", height: "10px", background: "var(--border)", borderRadius: "5px", overflow: "hidden", marginTop: "12px" }}>
          <div style={{ width: `${progressPercent}%`, height: "100%", background: "var(--primary)", transition: "width 0.3s ease" }} />
        </div>
      </section>

      <section>
        <h2 style={{ marginBottom: "16px" }}>{copy.map}</h2>
        {rootTopics.length === 0 ? (
          <div className="empty-card">
            <p className="muted">{copy.noTopics}</p>
            <Link className="button dashboard-action" href={`/modules/${module.id}/topics/new`}>
              {messages.topics.title}
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "16px" }}>
            {rootTopics.map((root) => (
              <details key={root.id} className="empty-card" open style={{ padding: "16px 20px" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "1.1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{root.title}</span>
                  <span className="status-pill" style={{ marginLeft: "12px" }}>
                    {copy.statuses[root.status as keyof typeof copy.statuses] ?? root.status}
                  </span>
                </summary>
                {root.children.length > 0 && (
                  <div style={{ display: "grid", gap: "10px", marginTop: "16px", paddingLeft: "12px", borderLeft: "2px solid var(--border)" }}>
                    {root.children.map((child) => (
                      <div key={child.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "var(--surface-muted)", borderRadius: "10px", gap: "16px" }}>
                        <div style={{ display: "grid", gap: "4px" }}>
                          <strong>{child.title}</strong>
                          <span className="muted" style={{ fontSize: "0.85rem" }}>
                            {child.latestAttempt
                              ? copy.score.replace("{score}", String(Math.round(child.latestAttempt.score))).replace("{kind}", child.latestAttempt.kind)
                              : copy.noEvaluations}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                          <span className="status-pill">{copy.statuses[child.status as keyof typeof copy.statuses] ?? child.status}</span>
                          <Link className="button secondary" href={`/topics/${child.id}`}>
                            {copy.studyTopic}
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </details>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
