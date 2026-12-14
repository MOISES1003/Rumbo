"use client";

import Link from "next/link";
import { useState } from "react";
import messages from "../../../../../messages/es.json";

type Mode = "full" | "quick" | "syllabus";
type Level = "beginner" | "intermediate" | "advanced";
type Draft = { id: string; proposal: { title: string; level?: Level; items: { title: string; position: number }[] } };

export default function NewTopicPage({ params }: { params: { moduleId: string } }) {
  const copy = messages.topics;
  const [mode, setMode] = useState<Mode>("full"); const [title, setTitle] = useState(""); const [level, setLevel] = useState<Level>("beginner"); const [sourceText, setSourceText] = useState(""); const [file, setFile] = useState<File>(); const [draft, setDraft] = useState<Draft>(); const [loading, setLoading] = useState(false); const [error, setError] = useState("");

  async function createDraft(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    const body = new FormData(); body.set("moduleId", params.moduleId); body.set("mode", mode); body.set("title", title); body.set("level", level); if (sourceText) body.set("sourceText", sourceText); if (file) body.set("file", file);
    const response = await fetch("/api/topic-drafts", { method: "POST", body });
    if (response.ok) setDraft(await response.json() as Draft); else setError(copy.error);
    setLoading(false);
  }

  function updateItem(index: number, value: string) { if (!draft) return; setDraft({ ...draft, proposal: { ...draft.proposal, items: draft.proposal.items.map((item, itemIndex) => itemIndex === index ? { ...item, title: value } : item) } }); }
  function removeItem(index: number) { if (!draft) return; setDraft({ ...draft, proposal: { ...draft.proposal, items: draft.proposal.items.filter((_, itemIndex) => itemIndex !== index).map((item, position) => ({ ...item, position })) } }); }
  function moveItem(index: number, direction: -1 | 1) { if (!draft) return; const next = index + direction; if (next < 0 || next >= draft.proposal.items.length) return; const items = [...draft.proposal.items]; [items[index], items[next]] = [items[next], items[index]]; setDraft({ ...draft, proposal: { ...draft.proposal, items: items.map((item, position) => ({ ...item, position })) } }); }
  function addItem() { if (!draft || draft.proposal.items.length >= 12) return; setDraft({ ...draft, proposal: { ...draft.proposal, items: [...draft.proposal.items, { title: copy.newItem, position: draft.proposal.items.length }] } }); }

  async function confirm() { if (!draft) return; setLoading(true); const response = await fetch(`/api/topic-drafts/${draft.id}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft.proposal) }); if (response.ok) { const created = await response.json() as { id: string }[]; window.location.assign(`/topics/${created[0]?.id ?? ""}`); } else setError(copy.error); setLoading(false); }

  return <main className="topic-wizard"><Link className="brand" href="/modules">{messages.brand.name}</Link><p className="eyebrow">{copy.eyebrow}</p><h1>{draft ? copy.reviewTitle : copy.title}</h1><p className="muted">{draft ? copy.reviewDescription : copy.description}</p>{!draft ? <form className="module-form" onSubmit={createDraft}><div className="mode-grid">{(["full", "quick", "syllabus"] as Mode[]).map((value) => <button className={`mode-card ${mode === value ? "selected" : ""}`} key={value} onClick={() => setMode(value)} type="button"><strong>{copy.modes[value].title}</strong><span>{copy.modes[value].description}</span></button>)}</div><div className="field"><label htmlFor="topic-title">{copy.topicTitle}</label><input id="topic-title" required value={title} onChange={(event) => setTitle(event.target.value)} /></div><div className="field"><label htmlFor="topic-level">{copy.level}</label><select id="topic-level" value={level} onChange={(event) => setLevel(event.target.value as Level)}><option value="beginner">{copy.levels.beginner}</option><option value="intermediate">{copy.levels.intermediate}</option><option value="advanced">{copy.levels.advanced}</option></select></div>{mode === "syllabus" && <><div className="field"><label htmlFor="source-text">{copy.sourceText}</label><textarea id="source-text" maxLength={60000} value={sourceText} onChange={(event) => setSourceText(event.target.value)} /></div><div className="field"><label htmlFor="source-file">{copy.sourceFile}</label><input id="source-file" accept=".pdf,.docx,.txt,.md" type="file" onChange={(event) => setFile(event.target.files?.[0])} /><span className="muted">{copy.sourceHelp}</span></div></>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button" disabled={loading} type="submit">{loading ? messages.auth.common.loading : copy.propose}</button></form> : <section className="module-form"><div className="review-list"><label htmlFor="proposal-title">{copy.topicTitle}</label><input id="proposal-title" value={draft.proposal.title} onChange={(event) => setDraft({ ...draft, proposal: { ...draft.proposal, title: event.target.value } })} />{draft.proposal.items.map((item, index) => <div className="review-item" key={`${item.position}-${item.title}`}><input aria-label={`${copy.item} ${index + 1}`} value={item.title} onChange={(event) => updateItem(index, event.target.value)} /><button onClick={() => moveItem(index, -1)} type="button">↑</button><button onClick={() => moveItem(index, 1)} type="button">↓</button><button className="danger-button" onClick={() => removeItem(index)} type="button">{copy.remove}</button></div>)}</div><div className="form-actions"><button className="button" disabled={loading || draft.proposal.items.length < 1} onClick={confirm} type="button">{loading ? messages.auth.common.loading : copy.confirm}</button><button className="button secondary" onClick={addItem} type="button">{copy.add}</button></div>{error && <p className="form-error" role="alert">{error}</p>}</section>}</main>;
}
