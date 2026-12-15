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
    <div className="question-list">
      {questions.map((question, index) => (
        <fieldset className="question-card" key={question.id}>
          <legend>
            {index + 1}. {question.statement ?? question.text}
          </legend>
          {question.options ? (
            question.options.map((option) => (
              <label key={option}>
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
              value={answers[question.id] ?? ""}
              onChange={(event) => onAnswerChange(question.id, event.target.value)}
            />
          )}
        </fieldset>
      ))}
    </div>
  );
}
