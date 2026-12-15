import type { StudyModuleRecord } from "@rumbo/core";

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
    <article className={`module-card module-${module.color}`}>
      <div className="module-card-top">
        <span className="module-icon" aria-hidden="true">
          {labels.iconLabel.slice(0, 1)}
        </span>
        <button className="module-edit" onClick={() => onEdit(module)} type="button">
          {labels.edit}
        </button>
      </div>
      <h2>{module.title}</h2>
      {module.description && <p className="muted">{module.description}</p>}
      <p className="module-progress">{progressText}</p>
      <div className="module-actions">
        <a className="button secondary" href={`/modules/${module.id}`}>
          {labels.map}
        </a>
        <button className="button secondary" onClick={() => onArchive(module.id)} type="button">
          {labels.archive}
        </button>
        <button className="danger-button" onClick={() => onDelete(module.id)} type="button">
          {labels.delete}
        </button>
      </div>
    </article>
  );
}
