"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Select, Textarea } from "@rumbo/ui";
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
    <main className="mx-auto w-full max-w-[900px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <Link className="font-bold tracking-[-0.02em] text-primary" href="/modules">
        {messages.brand.name}
      </Link>
      <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
      <h1 className="text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{draft ? copy.reviewTitle : copy.title}</h1>
      <p className="text-text-muted">{draft ? copy.reviewDescription : copy.description}</p>
      {!draft ? (
        <form className="mb-7 grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)]" onSubmit={handleCreateDraft}>
          <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
            {(["full", "quick", "syllabus"] as TopicMode[]).map((value) => (
              <button
                className={`grid min-h-[110px] cursor-pointer gap-2 rounded-card border bg-surface p-4 text-left text-text ${
                  mode === value ? "border-primary shadow-[0_0_0_3px_rgb(91,91,214,0.12)]" : "border-border"
                }`}
                key={value}
                onClick={() => setMode(value)}
                type="button"
              >
                <strong>{copy.modes[value].title}</strong>
                <span className="leading-[1.4] text-text-muted">{copy.modes[value].description}</span>
              </button>
            ))}
          </div>
          <Select id="topic-level" label={copy.level} value={level} onChange={(event) => setLevel(event.target.value as TopicLevel)}>
            <option value="beginner">{copy.levels.beginner}</option>
            <option value="intermediate">{copy.levels.intermediate}</option>
            <option value="advanced">{copy.levels.advanced}</option>
          </Select>
          {mode === "syllabus" && (
            <>
              <Textarea id="source-text" label={copy.sourceText} maxLength={60000} value={sourceText} onChange={(event) => setSourceText(event.target.value)} />
              <div className="grid gap-[7px]">
                <label htmlFor="source-file" className="text-sm font-semibold">
                  {copy.sourceFile}
                </label>
                <input
                  id="source-file"
                  accept=".pdf,.docx,.txt,.md"
                  type="file"
                  className="min-h-[46px] w-full rounded-control border border-border bg-surface px-3 py-2 text-text"
                  onChange={(event) => setFile(event.target.files?.[0])}
                />
                <span className="text-text-muted">{copy.sourceHelp}</span>
              </div>
            </>
          )}
          {error && (
            <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading}>
            {loading ? messages.auth.common.loading : copy.propose}
          </Button>
        </form>
      ) : (
        <section className="mb-7 grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)]">
          <div className="grid gap-3">
            <label htmlFor="proposal-title" className="font-bold">
              {copy.topicTitle}
            </label>
            <input
              id="proposal-title"
              className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-text"
              value={draft.proposal.title}
              onChange={(event) => setDraft({ ...draft, proposal: { ...draft.proposal, title: event.target.value } })}
            />
            {draft.proposal.items.map((item, index) => (
              <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 max-md:grid-cols-[1fr_auto_auto]" key={`${item.position}-${item.title}`}>
                <input
                  aria-label={`${copy.item} ${index + 1}`}
                  className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-text"
                  value={item.title}
                  onChange={(event) => updateItem(index, event.target.value)}
                />
                <button
                  className="grid size-[38px] cursor-pointer place-items-center rounded-control border border-border bg-surface-muted text-text"
                  onClick={() => moveItem(index, -1)}
                  type="button"
                >
                  ↑
                </button>
                <button
                  className="grid size-[38px] cursor-pointer place-items-center rounded-control border border-border bg-surface-muted text-text"
                  onClick={() => moveItem(index, 1)}
                  type="button"
                >
                  ↓
                </button>
                <Button variant="danger" className="max-md:col-span-full" onClick={() => removeItem(index)}>
                  {copy.remove}
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <Button disabled={loading || draft.proposal.items.length < 1} onClick={handleConfirm}>
              {loading ? messages.auth.common.loading : copy.confirm}
            </Button>
            <Button variant="secondary" onClick={addItem}>
              {copy.add}
            </Button>
          </div>
          {error && (
            <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
              {error}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
