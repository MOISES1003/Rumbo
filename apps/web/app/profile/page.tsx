"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import messages from "../../messages/es.json";

interface ProfileForm {
  goal: string;
  workContext: string;
  level: "beginner" | "intermediate" | "advanced";
  language: "es" | "en";
  detailLevel: "concise" | "detailed";
  examples: boolean;
  tone: "neutral" | "friendly" | "professional";
  customRules: string;
  practiceCount: 5 | 10 | 20;
}

const initialForm: ProfileForm = {
  goal: "",
  workContext: "",
  level: "beginner",
  language: "es",
  detailLevel: "detailed",
  examples: true,
  tone: "friendly",
  customRules: "",
  practiceCount: 5,
};

export default function ProfilePage() {
  const [form, setForm] = useState<ProfileForm>(initialForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    fetch("/api/profile")
      .then(async (response) => {
        if (response.status === 401) window.location.assign("/login");
        if (!response.ok) return null;
        return response.json();
      })
      .then((profile) => {
        if (profile) {
          setForm({
            goal: profile.goal,
            workContext: profile.workContext,
            level: profile.level,
            language: profile.language,
            detailLevel: profile.style.detailLevel,
            examples: profile.style.examples,
            tone: profile.style.tone,
            customRules: profile.customRules.join("\n"),
            practiceCount: profile.practiceCount,
          });
        }
      })
      .catch(() => setError(messages.profile.loadError))
      .finally(() => setIsLoading(false));
  }, []);

  const preview = useMemo(() => messages.profile.preview
    .replace("{goal}", form.goal || "tu objetivo")
    .replace("{workContext}", form.workContext || "tu contexto")
    .replace("{level}", messages.profile.levels[form.level])
    .replace("{detailLevel}", messages.profile[form.detailLevel])
    .replace("{tone}", messages.profile[form.tone]), [form]);

  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFeedback(undefined);
    setError(undefined);
  }

  async function saveProfile() {
    setIsSaving(true);
    setFeedback(undefined);
    setError(undefined);
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goal: form.goal,
        workContext: form.workContext,
        level: form.level,
        language: form.language,
        style: { detailLevel: form.detailLevel, examples: form.examples, tone: form.tone },
        customRules: form.customRules.split("\n").map((rule) => rule.trim()).filter(Boolean),
        practiceCount: form.practiceCount,
      }),
    });
    setIsSaving(false);
    if (!response.ok) {
      setError(messages.profile.saveError);
      return;
    }
    setFeedback(messages.profile.saved);
  }

  if (isLoading) return <main className="auth-page"><p className="muted">{messages.auth.common.loading}</p></main>;

  return (
    <main className="profile-page">
      <div className="profile-header"><Link className="brand" href="/dashboard">{messages.brand.name}</Link><p className="muted">{messages.profile.eyebrow}</p><h1>{messages.profile.title}</h1><p className="muted">{messages.profile.description}</p></div>
      <div className="profile-layout">
        <section className="profile-card" aria-label={messages.profile.title}>
          <div className="field"><label htmlFor="goal">{messages.profile.goal}</label><textarea id="goal" value={form.goal} maxLength={1500} onChange={(event) => update("goal", event.target.value)} /></div>
          <div className="field"><label htmlFor="work-context">{messages.profile.workContext}</label><textarea id="work-context" value={form.workContext} maxLength={1500} onChange={(event) => update("workContext", event.target.value)} /></div>
          <div className="profile-grid">
            <div className="field"><label htmlFor="level">{messages.profile.level}</label><select id="level" value={form.level} onChange={(event) => update("level", event.target.value as ProfileForm["level"])}><option value="beginner">{messages.profile.levels.beginner}</option><option value="intermediate">{messages.profile.levels.intermediate}</option><option value="advanced">{messages.profile.levels.advanced}</option></select></div>
            <div className="field"><label htmlFor="language">{messages.profile.language}</label><select id="language" value={form.language} onChange={(event) => update("language", event.target.value as ProfileForm["language"])}><option value="es">{messages.profile.spanish}</option><option value="en">{messages.profile.english}</option></select></div>
          </div>
          <div className="profile-grid">
            <div className="field"><label htmlFor="detail-level">{messages.profile.detailLevel}</label><select id="detail-level" value={form.detailLevel} onChange={(event) => update("detailLevel", event.target.value as ProfileForm["detailLevel"])}><option value="concise">{messages.profile.concise}</option><option value="detailed">{messages.profile.detailed}</option></select></div>
            <div className="field"><label htmlFor="tone">{messages.profile.tone}</label><select id="tone" value={form.tone} onChange={(event) => update("tone", event.target.value as ProfileForm["tone"])}><option value="neutral">{messages.profile.neutral}</option><option value="friendly">{messages.profile.friendly}</option><option value="professional">{messages.profile.professional}</option></select></div>
          </div>
          <label className="checkbox-field"><input checked={form.examples} type="checkbox" onChange={(event) => update("examples", event.target.checked)} /> {messages.profile.examples}</label>
          <div className="field"><label htmlFor="practice-count">{messages.profile.practiceCount}</label><select id="practice-count" value={form.practiceCount} onChange={(event) => update("practiceCount", Number(event.target.value) as ProfileForm["practiceCount"])}><option value="5">5</option><option value="10">10</option><option value="20">20</option></select></div>
          <div className="field"><label htmlFor="custom-rules">{messages.profile.customRules}</label><textarea id="custom-rules" value={form.customRules} onChange={(event) => update("customRules", event.target.value)} /><span className="muted">{messages.profile.customRulesHelp}</span></div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          {feedback ? <p className="form-success" role="status">{feedback}</p> : null}
          <button className="button" disabled={isSaving} type="button" onClick={saveProfile}>{isSaving ? messages.auth.common.loading : messages.profile.save}</button>
        </section>
        <aside className="preview-card" aria-labelledby="preview-title"><h2 id="preview-title">{messages.profile.previewTitle}</h2><p className="muted">{preview}</p></aside>
      </div>
    </main>
  );
}
