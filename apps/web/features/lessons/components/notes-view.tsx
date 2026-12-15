import type { NotesContent, ReadingContent } from "@rumbo/core";

/** Presentational rendering of the notes stage (spec M6). Markdown stays text until the M12 markdown renderer lands. */
export function NotesView({ content }: { content: NotesContent }) {
  return (
    <>
      <h1>{content.title}</h1>
      <p className="lesson-summary">{content.summary}</p>
      <ul>
        {content.keyPoints.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {content.sections.map((section) => (
        <article key={section.heading}>
          <h2>{section.heading}</h2>
          <p className="lesson-markdown">{section.markdown}</p>
        </article>
      ))}
    </>
  );
}

/** Presentational rendering of the reading stage (spec M6). */
export function ReadingView({
  content,
  glossaryTitle,
  furtherTopicsTitle,
}: {
  content: ReadingContent;
  glossaryTitle: string;
  furtherTopicsTitle: string;
}) {
  return (
    <>
      <p className="lesson-markdown">{content.markdown}</p>
      {content.glossary.length > 0 && (
        <>
          <h2>{glossaryTitle}</h2>
          <ul>
            {content.glossary.map((item) => (
              <li key={item.term}>
                <strong>{item.term}:</strong> {item.definition}
              </li>
            ))}
          </ul>
        </>
      )}
      {content.furtherTopics.length > 0 && (
        <>
          <h2>{furtherTopicsTitle}</h2>
          <ul>
            {content.furtherTopics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
