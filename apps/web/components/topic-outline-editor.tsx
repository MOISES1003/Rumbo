"use client";

import type { TopicCreationMode, TopicDraft } from "@rumbo/core";
import { useTranslations } from "next-intl";
import {
  type EditableTopicOutline,
  moveOutlineItem,
} from "@/components/topic-outline-types";
import { TopicRootEditor } from "@/components/topic-root-editor";

interface TopicOutlineEditorProps {
  readonly mode: TopicCreationMode;
  readonly outline: EditableTopicOutline;
  readonly onChange: (outline: EditableTopicOutline) => void;
}

export function TopicOutlineEditor({
  mode,
  outline,
  onChange,
}: TopicOutlineEditorProps) {
  const t = useTranslations("Dashboard");

  function updateRoot(index: number, changes: Partial<TopicDraft>) {
    onChange({
      topics: outline.topics.map((root, rootIndex) =>
        rootIndex === index ? { ...root, ...changes } : root,
      ),
    });
  }

  function updateSubtopic(
    rootIndex: number,
    subtopicIndex: number,
    changes: Partial<TopicDraft>,
  ) {
    onChange({
      topics: outline.topics.map((root, index) =>
        index === rootIndex
          ? {
              ...root,
              subtopics: root.subtopics.map((subtopic, childIndex) =>
                childIndex === subtopicIndex
                  ? { ...subtopic, ...changes }
                  : subtopic,
              ),
            }
          : root,
      ),
    });
  }

  function updateRootOrder(index: number, offset: number) {
    onChange({ topics: moveOutlineItem(outline.topics, index, offset) });
  }

  function updateSubtopicOrder(
    rootIndex: number,
    index: number,
    offset: number,
  ) {
    onChange({
      topics: outline.topics.map((root, position) =>
        position === rootIndex
          ? {
              ...root,
              subtopics: moveOutlineItem(root.subtopics, index, offset),
            }
          : root,
      ),
    });
  }

  function removeRoot(index: number) {
    onChange({
      topics: outline.topics.filter((_, rootIndex) => rootIndex !== index),
    });
  }

  function addRoot() {
    onChange({
      topics: [
        ...outline.topics,
        {
          title: "",
          description: "",
          instructions: "",
          editorId: crypto.randomUUID(),
          subtopics: [],
        },
      ],
    });
  }

  function addSubtopic(rootIndex: number) {
    onChange({
      topics: outline.topics.map((root, index) =>
        index === rootIndex
          ? {
              ...root,
              subtopics: [
                ...root.subtopics,
                {
                  title: "",
                  description: "",
                  instructions: "",
                  editorId: crypto.randomUUID(),
                },
              ],
            }
          : root,
      ),
    });
  }

  function removeSubtopic(rootIndex: number, subtopicIndex: number) {
    onChange({
      topics: outline.topics.map((root, index) =>
        index === rootIndex
          ? {
              ...root,
              subtopics: root.subtopics.filter(
                (_, childIndex) => childIndex !== subtopicIndex,
              ),
            }
          : root,
      ),
    });
  }

  return (
    <div className="outline-editor">
      {outline.topics.map((root, rootIndex) => (
        <TopicRootEditor
          count={outline.topics.length}
          index={rootIndex}
          key={root.editorId}
          onAddSubtopic={() => addSubtopic(rootIndex)}
          onChange={(changes) => updateRoot(rootIndex, changes)}
          onChangeSubtopic={(index, changes) =>
            updateSubtopic(rootIndex, index, changes)
          }
          onMove={(offset) => updateRootOrder(rootIndex, offset)}
          onMoveSubtopic={(index, offset) =>
            updateSubtopicOrder(rootIndex, index, offset)
          }
          onRemove={() => removeRoot(rootIndex)}
          onRemoveSubtopic={(index) => removeSubtopic(rootIndex, index)}
          root={root}
        />
      ))}
      {mode === "imported" ? (
        <button
          className="button button-secondary"
          onClick={addRoot}
          type="button"
        >
          {t("addRoot")}
        </button>
      ) : null}
    </div>
  );
}
