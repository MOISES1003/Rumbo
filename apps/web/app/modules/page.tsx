"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import messages from "../../messages/es.json";

type Icon = "book-open" | "code" | "briefcase" | "languages" | "calculator" | "flask" | "palette";
type Color = "violet" | "blue" | "green" | "orange" | "pink" | "slate";
type Module = { id: string; title: string; description: string; objective: string; icon: Icon; color: Color; topicCount: number; completedTopicCount: number; archivedAt: string | null };
type FormState = Omit<Module, "id" | "topicCount" | "completedTopicCount" | "archivedAt">;

const emptyForm: FormState = { title: "", description: "", objective: "", icon: "book-open", color: "violet" };

export default function ModulesPage() {
  const copy = messages.modules;
  const [modules, setModules] = useState<Module[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string>();
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadModules() {
    const response = await fetch("/api/study-modules");
    if (response.status === 401) window.location.assign("/login");
    if (response.ok) setModules(await response.json() as Module[]); else setError(copy.error);
    setLoading(false);
  }
  useEffect(() => { void loadModules(); }, []);

  function openCreate() { setEditingId(undefined); setForm(emptyForm); setShowForm(true); setError(""); }
  function openEdit(module: Module) { setEditingId(module.id); setForm({ title: module.title, description: module.description, objective: module.objective, icon: module.icon, color: module.color }); setShowForm(true); setError(""); }
  function update<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((current) => ({ ...current, [key]: value })); }

  async function save(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    const response = await fetch(editingId ? `/api/study-modules/${editingId}` : "/api/study-modules", { method: editingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!response.ok) setError(copy.error); else { setShowForm(false); await loadModules(); }
    setSaving(false);
  }

  async function archive(id: string) {
    if (!window.confirm(copy.archiveConfirmation)) return;
    const response = await fetch(`/api/study-modules/${id}`, { method: "PATCH" });
    if (response.ok) setModules((items) => items.filter((item) => item.id !== id)); else setError(copy.error);
  }

  async function remove(id: string) {
    if (!window.confirm(copy.deleteConfirmation)) return;
    const response = await fetch(`/api/study-modules/${id}`, { method: "DELETE" });
    if (response.ok) setModules((items) => items.filter((item) => item.id !== id)); else setError(copy.error);
  }

  return <main className="modules-page"><header className="modules-header"><Link className="brand" href="/dashboard">{messages.brand.name}</Link><p className="eyebrow">{copy.eyebrow}</p><div className="modules-title-row"><div><h1>{copy.title}</h1><p className="muted">{copy.description}</p></div><button className="button" onClick={openCreate} type="button">{copy.new}</button></div></header>
    {showForm && <form className="module-form" onSubmit={save}><h2>{editingId ? copy.edit : copy.new}</h2><div className="profile-grid"><div className="field"><label htmlFor="module-title">{copy.titleField}</label><input id="module-title" maxLength={120} required value={form.title} onChange={(event) => update("title", event.target.value)} /></div><div className="field"><label htmlFor="module-icon">{copy.iconField}</label><select id="module-icon" value={form.icon} onChange={(event) => update("icon", event.target.value as Icon)}>{Object.entries(copy.icons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></div><div className="field"><label htmlFor="module-description">{copy.descriptionField}</label><textarea id="module-description" maxLength={500} value={form.description} onChange={(event) => update("description", event.target.value)} /></div><div className="field"><label htmlFor="module-objective">{copy.objectiveField}</label><textarea id="module-objective" maxLength={500} value={form.objective} onChange={(event) => update("objective", event.target.value)} /></div><div className="field"><label htmlFor="module-color">{copy.colorField}</label><select id="module-color" value={form.color} onChange={(event) => update("color", event.target.value as Color)}>{Object.entries(copy.colors).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><div className="form-actions"><button className="button" disabled={saving} type="submit">{saving ? messages.auth.common.loading : editingId ? copy.save : copy.create}</button><button className="button secondary" onClick={() => setShowForm(false)} type="button">{copy.cancel}</button></div></form>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <p className="muted">{messages.auth.common.loading}</p> : modules.length === 0 ? <section className="empty-card"><h2>{copy.empty}</h2><button className="button" onClick={openCreate} type="button">{copy.new}</button></section> : <section className="module-grid" aria-label={copy.title}>{modules.map((module) => <article className={`module-card module-${module.color}`} key={module.id}><div className="module-card-top"><span className="module-icon" aria-hidden="true">{copy.icons[module.icon].slice(0, 1)}</span><button className="module-edit" onClick={() => openEdit(module)} type="button">{copy.edit}</button></div><h2>{module.title}</h2>{module.description && <p className="muted">{module.description}</p>}<p className="module-progress">{module.topicCount ? copy.progress.replace("{completed}", String(module.completedTopicCount)).replace("{total}", String(module.topicCount)) : copy.noTopics}</p><div className="module-actions"><a className="button secondary" href={`/modules/${module.id}/topics/new`}>{messages.topics.title}</a><button className="button secondary" onClick={() => archive(module.id)} type="button">{copy.archive}</button><button className="danger-button" onClick={() => remove(module.id)} type="button">{copy.delete}</button></div></article>)}</section>}
  </main>;
}
