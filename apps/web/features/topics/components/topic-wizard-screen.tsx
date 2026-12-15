"use client";

import Link from "next/link";
import { useState } from "react";
import type { TopicDraftRecord, TopicMode } from "@rumbo/core/client";
import messages from "../../../messages/es.json";
import { useConfirmTopicDraft, useCreateTopicDraft } from "../hooks/use-topic-drafts";
import type { TopicLevel } from "../api/topics-api";

/**
 * Container for the new-topic wizard (spec M5): mode A/B/C draft creation,
 * then a mandatory review step where the proposal can be edited before
 * confirming. Nothing becomes a topic until the review is confirmed.
 */
export function TopicWizardScreen({ moduleId }: { moduleId: string }) {
  const copy = messages.topics;
  const [mode, setMode] = useState<TopicMode>("full");
  const [level, setLevel] = useState<TopicLevel>("beginner");
  const [sourceText, setSourceText] = useState("");
  const [file, setFile] = useState<File>();
  const [draft, setDraft] = useState<TopicDraftRecord | null>(null);
  const [error, setError] = useState("");

  const createDraft = useCreateTopicDraft();
  const confirmDraft = useConfirmTopicDraft();
  const loading = createDraft.isPending || confirmDraft.isPending;

  function displayError(cause: Error): string {
    return cause.message && cause.message !== "REQUEST_FAILED" ? cause.message : copy.error;
  }

  function handleCreateDraft(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    createDraft.mutate(
      { moduleId, mode, level, sourceText: sourceText || undefined, file },
      {
        onSuccess: (created) => setDraft(created),
        onError: (cause) => setError(displayError(cause)),
      },
    );
  }

  function updateItem(index: number, value: string) {
    if (!draft) return;
    setDraft({ ...draft, proposal: { ...draft.proposal, items: draft.proposal.items.map((item, itemIndex) => (itemIndex === index ? { ...item, title: value } : item)) } });
  }

  function removeItem(index: number) {
    if (!draft) return;
    setDraft({
      ...draft,
      proposal: { ...draft.proposal, items: draft.proposal.items.filter((_, itemIndex) => itemIndex !== index).map((item, position) => ({ ...item, position })) },
    });
  }

  function moveItem(index: number, direction: -1 | 1) {
    if (!draft) return;
    const next = index + direction;
    if (next < 0 || next >= draft.proposal.items.length) return;
    const items = [...draft.proposal.items];
    [items[index], items[next]] = [items[next], items[index]];
    setDraft({ ...draft, proposal: { ...draft.proposal, items: items.map((item, position) => ({ ...item, position })) } });
  }

  function addItem() {
    if (!draft || draft.proposal.items.length >= 12) return;
    setDraft({ ...draft, proposal: { ...draft.proposal, items: [...draft.proposal.items, { title: copy.newItem, position: draft.proposal.items.length }] } });
  }

  function handleConfirm() {
    if (!draft) return;
    setError("");
    confirmDraft.mutate(
      { id: draft.id, proposal: draft.proposal },
      {
        onSuccess: (created) => window.location.assign(`/topics/${created[0]?.id ?? ""}`),
        onError: (cause) => setError(displayError(cause)),
      },
    );
  }

  return (
    <main className="topic-wizard">
      <Link className="brand" href="/modules">
        {messages.brand.name}
      </Link>
      <p className="eyebrow">{copy.eyebrow}</p>
      <h1>{draft ? copy.reviewTitle : copy.title}</h1>
      <p className="muted">{draft ? copy.reviewDescription : copy.description}</p>
      {!draft ? (
        <form className="module-form" onSubmit={handleCreateDraft}>
          <div className="mode-grid">
            {(["full", "quick", "syllabus"] as TopicMode[]).map((value) => (
              <button className={`mode-card ${mode === value ? "selected" : ""}`} key={value} onClick={() => setMode(value)} type="button">
                <strong>{copy.modes[value].title}</strong>
                <span>{copy.modes[value].description}</span>
              </button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="topic-level">{copy.level}</label>
            <select id="topic-level" value={level} onChange={(event) => setLevel(event.target.value as TopicLevel)}>
              <option value="beginner">{copy.levels.beginner}</option>
              <option value="intermediate">{copy.levels.intermediate}</option>
              <option value="advanced">{copy.levels.advanced}</option>
            </select>
          </div>
          {mode === "syllabus" && (
            <>
              <div className="field">
                <label htmlFor="source-text">{copy.sourceText}</label>
                <textarea id="source-text" maxLength={60000} value={sourceText} onChange={(event) => setSourceText(event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="source-file">{copy.sourceFile}</label>
                <input id="source-file" accept=".pdf,.docx,.txt,.md" type="file" onChange={(event) => setFile(event.target.files?.[0])} />
                <span className="muted">{copy.sourceHelp}</span>
              </div>
            </>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button" disabled={loading} type="submit">
            {loading ? messages.auth.common.loading : copy.propose}
          </button>
        </form>
      ) : (
        <section className="module-form">
          <div className="review-list">
            <label htmlFor="proposal-title">{copy.topicTitle}</label>
            <input
              id="proposal-title"
              value={draft.proposal.title}
              onChange={(event) => setDraft({ ...draft, proposal: { ...draft.proposal, title: event.target.value } })}
            />
            {draft.proposal.items.map((item, index) => (
              <div className="review-item" key={`${item.position}-${item.title}`}>
                <input aria-label={`${copy.item} ${index + 1}`} value={item.title} onChange={(event) => updateItem(index, event.target.value)} />
                <button onClick={() => moveItem(index, -1)} type="button">
                  ↑
                </button>
                <button onClick={() => moveItem(index, 1)} type="button">
                  ↓
                </button>
                <button className="danger-button" onClick={() => removeItem(index)} type="button">
                  {copy.remove}
                </button>
              </div>
            ))}
          </div>
          <div className="form-actions">
            <button className="button" disabled={loading || draft.proposal.items.length < 1} onClick={handleConfirm} type="button">
              {loading ? messages.auth.common.loading : copy.confirm}
            </button>
            <button className="button secondary" onClick={addItem} type="button">
              {copy.add}
            </button>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
