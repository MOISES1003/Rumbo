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
    <nav className="my-7 mb-5 flex gap-5 rounded-card border border-border bg-surface p-4 max-md:flex-col" aria-label="Etapas de estudio">
      {groups.map((group) => (
        <div key={group.label} className="grid gap-2">
          <strong>{group.label}</strong>
          <div className="flex flex-wrap gap-1.5">
            {group.stages.map((stage) => (
              <button
                className={`cursor-pointer rounded-control border-0 bg-transparent px-2.5 py-2 text-text-muted hover:bg-surface-muted hover:font-bold hover:text-primary-strong ${
                  stage === activeStage ? "bg-surface-muted font-bold text-primary-strong" : ""
                }`}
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
