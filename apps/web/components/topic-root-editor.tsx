"use client";

import type { TopicDraft } from "@rumbo/core";
import { useTranslations } from "next-intl";
import type { EditableTopicRoot } from "@/components/topic-outline-types";
import { TopicSubtopicEditor } from "@/components/topic-subtopic-editor";

interface TopicRootEditorProps {
  readonly root: EditableTopicRoot;
  readonly index: number;
  readonly count: number;
  readonly onChange: (changes: Partial<TopicDraft>) => void;
  readonly onRemove: () => void;
  readonly onMove: (offset: number) => void;
  readonly onAddSubtopic: () => void;
  readonly onChangeSubtopic: (
    index: number,
    changes: Partial<TopicDraft>,
  ) => void;
  readonly onMoveSubtopic: (index: number, offset: number) => void;
  readonly onRemoveSubtopic: (index: number) => void;
}

export function TopicRootEditor({
  root,
  index,
  count,
  onChange,
  onRemove,
  onMove,
  onAddSubtopic,
  onChangeSubtopic,
  onMoveSubtopic,
  onRemoveSubtopic,
}: TopicRootEditorProps) {
  const t = useTranslations("Dashboard");

  return (
    <fieldset className="outline-card">
      <legend className="form-legend">
        {t("rootTopic", { number: index + 1 })}
      </legend>
      <div className="outline-toolbar">
        <button
          aria-label={t("moveRootUp", { number: index + 1 })}
          className="button button-secondary"
          disabled={index === 0}
          onClick={() => onMove(-1)}
          type="button"
        >
          ↑
        </button>
        <button
          aria-label={t("moveRootDown", { number: index + 1 })}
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
          {t("removeRoot")}
        </button>
      </div>
      <label className="form-label">
        {t("rootTitle")}
        <input
          className="form-control"
          maxLength={120}
          onChange={(event) => onChange({ title: event.target.value })}
          value={root.title}
        />
      </label>
      <label className="form-label">
        {t("rootDescription")}
        <textarea
          className="form-control form-textarea"
          maxLength={500}
          onChange={(event) => onChange({ description: event.target.value })}
          value={root.description}
        />
      </label>
      <label className="form-label">
        {t("topicInstructions")}
        <textarea
          className="form-control form-textarea"
          maxLength={1500}
          onChange={(event) => onChange({ instructions: event.target.value })}
          value={root.instructions}
        />
      </label>

      <div className="outline-subtopics">
        {root.subtopics.map((subtopic, subtopicIndex) => (
          <TopicSubtopicEditor
            count={root.subtopics.length}
            index={subtopicIndex}
            key={subtopic.editorId}
            onChange={(changes) => onChangeSubtopic(subtopicIndex, changes)}
            onMove={(offset) => onMoveSubtopic(subtopicIndex, offset)}
            onRemove={() => onRemoveSubtopic(subtopicIndex)}
            subtopic={subtopic}
          />
        ))}
        <button
          className="button button-secondary"
          onClick={onAddSubtopic}
          type="button"
        >
          {t("addSubtopic")}
        </button>
      </div>
    </fieldset>
  );
}
