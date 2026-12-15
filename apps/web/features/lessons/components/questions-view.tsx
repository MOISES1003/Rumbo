export interface LessonQuestionView {
  id: string;
  statement?: string;
  text?: string;
  type: "multiple_choice" | "true_false" | "short_answer";
  options?: string[];
  expectedAnswer: string;
  explanation: string;
  concept: string;
}

/** Presentational question list for exercises/review/quiz stages. Answers are controlled by the container. */
export function QuestionsView({
  questions,
  answers,
  onAnswerChange,
}: {
  questions: LessonQuestionView[];
  answers: Record<string, string>;
  onAnswerChange: (questionId: string, response: string) => void;
}) {
  return (
    <div className="grid gap-3.5">
      {questions.map((question, index) => (
        <fieldset className="grid gap-2.5 rounded-card border border-border p-4" key={question.id}>
          <legend className="px-1.5 font-bold">
            {index + 1}. {question.statement ?? question.text}
          </legend>
          {question.options ? (
            question.options.map((option) => (
              <label key={option} className="text-text-muted">
                <input
                  name={question.id}
                  type="radio"
                  value={option}
                  checked={answers[question.id] === option}
                  onChange={(event) => onAnswerChange(question.id, event.target.value)}
                />
                {option}
              </label>
            ))
          ) : (
            <input
              aria-label={`Respuesta ${index + 1}`}
              className="min-h-[42px] w-full rounded-control border border-border bg-surface px-2.5 text-text"
              value={answers[question.id] ?? ""}
              onChange={(event) => onAnswerChange(question.id, event.target.value)}
            />
          )}
        </fieldset>
      ))}
    </div>
  );
}
