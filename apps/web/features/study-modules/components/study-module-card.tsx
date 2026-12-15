import type { StudyModuleInput, StudyModuleRecord } from "@rumbo/core";
import { Button } from "@rumbo/ui";

/** Top-border accent per module color (from the legacy .module-* classes). */
export const MODULE_BORDER_COLORS: Record<StudyModuleInput["color"], string> = {
  violet: "#7565d8",
  blue: "#3d82d7",
  green: "#3d9b73",
  orange: "#d8863d",
  pink: "#d45d9e",
  slate: "#657083",
};

export interface StudyModuleCardLabels {
  edit: string;
  map: string;
  archive: string;
  delete: string;
  progress: string;
  noTopics: string;
  iconLabel: string;
}

/** Presentational card for one study module (M4). Data arrives via props. */
export function StudyModuleCard({
  module,
  labels,
  onEdit,
  onArchive,
  onDelete,
}: {
  module: StudyModuleRecord;
  labels: StudyModuleCardLabels;
  onEdit: (module: StudyModuleRecord) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const progressText = module.topicCount
    ? labels.progress.replace("{completed}", String(module.completedTopicCount)).replace("{total}", String(module.topicCount))
    : labels.noTopics;

  return (
    <article
      className="grid gap-3 rounded-panel border border-border bg-surface p-[22px] shadow-raised"
      style={{ borderTopWidth: 5, borderTopColor: MODULE_BORDER_COLORS[module.color] }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-[38px] place-items-center rounded-[10px] bg-primary font-extrabold text-white" aria-hidden="true">
          {labels.iconLabel.slice(0, 1)}
        </span>
        <button className="cursor-pointer border-0 bg-transparent p-0 font-bold text-primary-strong" onClick={() => onEdit(module)} type="button">
          {labels.edit}
        </button>
      </div>
      <h2 className="m-0">{module.title}</h2>
      {module.description && <p className="m-0 text-text-muted">{module.description}</p>}
      <p className="m-0 text-[0.9rem] text-text-muted">{progressText}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border"
          href={`/modules/${module.id}`}
        >
          {labels.map}
        </a>
        <Button variant="secondary" onClick={() => onArchive(module.id)}>
          {labels.archive}
        </Button>
        <Button variant="danger" onClick={() => onDelete(module.id)}>
          {labels.delete}
        </Button>
      </div>
    </article>
  );
}
