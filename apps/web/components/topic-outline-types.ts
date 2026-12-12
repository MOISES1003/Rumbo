import type { TopicDraft, TopicOutline } from "@rumbo/core";

export interface EditableTopicDraft extends TopicDraft {
  readonly editorId: string;
}

export interface EditableTopicRoot extends EditableTopicDraft {
  readonly subtopics: readonly EditableTopicDraft[];
}

export interface EditableTopicOutline {
  readonly topics: readonly EditableTopicRoot[];
}

export function makeEditableOutline(
  outline: TopicOutline,
): EditableTopicOutline {
  return {
    topics: outline.topics.map((root) => ({
      ...root,
      editorId: crypto.randomUUID(),
      subtopics: root.subtopics.map((subtopic) => ({
        ...subtopic,
        editorId: crypto.randomUUID(),
      })),
    })),
  };
}

export function toTopicOutline(outline: EditableTopicOutline): TopicOutline {
  return {
    topics: outline.topics.map(({ editorId: _rootId, ...root }) => ({
      ...root,
      subtopics: root.subtopics.map(
        ({ editorId: _subtopicId, ...subtopic }) => subtopic,
      ),
    })),
  };
}

export function moveOutlineItem<T>(
  items: readonly T[],
  index: number,
  offset: number,
): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return [...items];
  const updated = [...items];
  [updated[index], updated[target]] = [updated[target], updated[index]];
  return updated;
}
