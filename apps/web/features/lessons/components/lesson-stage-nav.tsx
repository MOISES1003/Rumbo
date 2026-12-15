import type { LessonStage } from "@rumbo/core";

export interface LessonStageGroup {
  label: string;
  stages: LessonStage[];
}

/** Presentational stage navigation (Aprender / Practicar / Evaluar groups). */
export function LessonStageNav({
  groups,
  activeStage,
  stageLabels,
  onSelect,
}: {
  groups: LessonStageGroup[];
  activeStage: LessonStage;
  stageLabels: Record<LessonStage, string>;
  onSelect: (stage: LessonStage) => void;
}) {
  return (
    <nav className="lesson-groups" aria-label="Etapas de estudio">
      {groups.map((group) => (
        <div key={group.label}>
          <strong>{group.label}</strong>
          <div>
            {group.stages.map((stage) => (
              <button
                className={stage === activeStage ? "lesson-tab active" : "lesson-tab"}
                key={stage}
                onClick={() => onSelect(stage)}
                type="button"
              >
                {stageLabels[stage]}
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}
