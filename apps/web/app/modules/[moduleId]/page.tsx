import { redirect } from "next/navigation";
import Link from "next/link";
import messages from "../../../messages/es.json";
import { Badge, Progress } from "@rumbo/ui";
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
      <div className="mb-7">
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{module.title}</p>
        <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
          <div>
            <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{module.title}</h1>
            {module.description && <p className="text-text-muted">{module.description}</p>}
            {module.objective && (
              <p className="text-text-muted">
                <strong>{copy.objectiveField}:</strong> {module.objective}
              </p>
            )}
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href={`/modules/${module.id}/topics/new`}>
            {messages.topics.title}
          </Link>
        </div>
      </div>

      <section className="mb-7 rounded-panel border border-border bg-surface p-[clamp(24px,5vw,48px)]">
        <h2 style={{ marginBottom: "8px", fontSize: "1.1rem" }}>
          {copy.progress.replace("{completed}", String(completedSubtopics)).replace("{total}", String(totalSubtopics))} ({progressPercent}%)
        </h2>
        <Progress
          value={progressPercent}
          label={copy.progress.replace("{completed}", String(completedSubtopics)).replace("{total}", String(totalSubtopics))}
        />
      </section>

      <section>
        <h2 style={{ marginBottom: "16px" }}>{copy.map}</h2>
        {rootTopics.length === 0 ? (
          <div className="rounded-panel border border-border bg-surface p-[clamp(24px,5vw,48px)]">
            <p className="text-text-muted">{copy.noTopics}</p>
            <Link className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-control bg-primary px-4 font-bold text-white hover:bg-primary-strong" href={`/modules/${module.id}/topics/new`}>
              {messages.topics.title}
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "16px" }}>
            {rootTopics.map((root) => (
              <details key={root.id} className="rounded-panel border border-border bg-surface px-5 py-4" open>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "1.1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{root.title}</span>
                  <Badge style={{ marginLeft: "12px" }}>{copy.statuses[root.status as keyof typeof copy.statuses] ?? root.status}</Badge>
                </summary>
                {root.children.length > 0 && (
                  <div style={{ display: "grid", gap: "10px", marginTop: "16px", paddingLeft: "12px", borderLeft: "2px solid var(--border)" }}>
                    {root.children.map((child) => (
                      <div key={child.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "var(--surface-muted)", borderRadius: "10px", gap: "16px" }}>
                        <div style={{ display: "grid", gap: "4px" }}>
                          <strong>{child.title}</strong>
                          <span className="text-text-muted" style={{ fontSize: "0.85rem" }}>
                            {child.latestAttempt
                              ? copy.score.replace("{score}", String(Math.round(child.latestAttempt.score))).replace("{kind}", child.latestAttempt.kind)
                              : copy.noEvaluations}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                          <Badge>{copy.statuses[child.status as keyof typeof copy.statuses] ?? child.status}</Badge>
                          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href={`/topics/${child.id}`}>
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
