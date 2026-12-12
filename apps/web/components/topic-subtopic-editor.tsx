"use client";

import type { TopicDraft } from "@rumbo/core";
import { useTranslations } from "next-intl";
import type { EditableTopicDraft } from "@/components/topic-outline-types";

interface TopicSubtopicEditorProps {
  readonly subtopic: EditableTopicDraft;
  readonly index: number;
  readonly count: number;
  readonly onChange: (changes: Partial<TopicDraft>) => void;
  readonly onMove: (offset: number) => void;
  readonly onRemove: () => void;
}

export function TopicSubtopicEditor({
  subtopic,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: TopicSubtopicEditorProps) {
  const t = useTranslations("Dashboard");

  return (
    <fieldset className="outline-subtopic">
      <legend className="form-legend">
        {t("subtopicNumber", { number: index + 1 })}
      </legend>
      <div className="outline-toolbar">
        <button
          aria-label={t("moveSubtopicUp", { number: index + 1 })}
          className="button button-secondary"
          disabled={index === 0}
          onClick={() => onMove(-1)}
          type="button"
        >
          ↑
        </button>
        <button
          aria-label={t("moveSubtopicDown", { number: index + 1 })}
          className="button button-secondary"
          disabled={index === count - 1}
          onClick={() => onMove(1)}
          type="button"
        >
          ↓
        </button>
        <button
          className="button button-danger"
          disabled={count === 1}
          onClick={onRemove}
          type="button"
        >
          {t("removeSubtopic")}
        </button>
      </div>
      <label className="form-label">
        {t("subtopicTitle")}
        <input
          className="form-control"
          maxLength={120}
          onChange={(event) => onChange({ title: event.target.value })}
          value={subtopic.title}
        />
      </label>
      <label className="form-label">
        {t("subtopicDescription")}
        <textarea
          className="form-control form-textarea"
          maxLength={500}
          onChange={(event) => onChange({ description: event.target.value })}
          value={subtopic.description}
        />
      </label>
      <label className="form-label">
        {t("topicInstructions")}
        <textarea
          className="form-control form-textarea"
          maxLength={1500}
          onChange={(event) => onChange({ instructions: event.target.value })}
          value={subtopic.instructions}
        />
      </label>
    </fieldset>
  );
}
