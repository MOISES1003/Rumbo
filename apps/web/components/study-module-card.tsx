"use client";

import type { AIProviderId, TopicCreationMode } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LessonViewer } from "@/components/lesson-viewer";
import type { ModuleView } from "@/components/study-module-types";
import { TopicCreator } from "@/components/topic-creator";

interface StudyModuleCardProps {
  readonly module: ModuleView;
  readonly enabledProviders: readonly AIProviderId[];
  readonly enabledTopicModes: readonly TopicCreationMode[];
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly creatorOpen: boolean;
  readonly onEdit: () => void;
  readonly onArchive: () => void;
  readonly onDelete: () => void;
  readonly onMove: (offset: number) => void;
  readonly onStartTopic: (topicId: string) => void;
  readonly onToggleCreator: () => void;
  readonly onTopicsCreated: () => void;
}

export function StudyModuleCard({
  module,
  enabledProviders,
  enabledTopicModes,
  isFirst,
  isLast,
  creatorOpen,
  onEdit,
  onArchive,
  onDelete,
  onMove,
  onStartTopic,
  onToggleCreator,
  onTopicsCreated,
}: StudyModuleCardProps) {
  const t = useTranslations("Dashboard");
  const roots = module.topics
    .filter((topic) => topic.parentId === null)
    .sort((left, right) => left.position - right.position);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  return (
    <article className="module-card">
      <header className="module-card-header">
        <div>
          <span className="module-progress-label">
            {t("moduleProgress", { progress: module.progress })}
          </span>
          <h3>{module.title}</h3>
          <div className="module-badges">
            <span>{t(`moduleIcons.${module.icon}`)}</span>
            <span>{t(`moduleColors.${module.color}`)}</span>
          </div>
        </div>
        <div className="module-card-controls">
          <button
            aria-label={t("moveModuleUp", { title: module.title })}
            className="button button-secondary"
            disabled={isFirst}
            onClick={() => onMove(-1)}
            type="button"
          >
            ↑
          </button>
          <button
            aria-label={t("moveModuleDown", { title: module.title })}
            className="button button-secondary"
            disabled={isLast}
            onClick={() => onMove(1)}
            type="button"
          >
            ↓
          </button>
          <progress
            aria-label={t("moduleProgress", { progress: module.progress })}
            className="module-progress"
            max={100}
            value={module.progress}
          />
        </div>
      </header>
      {module.description ? (
        <p className="form-description">{module.description}</p>
      ) : null}
      {module.objective ? (
        <p className="module-objective">
          <strong>{t("moduleObjective")}:</strong> {module.objective}
        </p>
      ) : null}
      {roots.length ? (
        <ul className="topic-tree">
          {roots.map((root) => (
            <li key={root.id}>
              <strong>{root.title}</strong>
              <ul>
                {module.topics
                  .filter((topic) => topic.parentId === root.id)
                  .sort((left, right) => left.position - right.position)
                  .map((topic) => (
                    <li className="topic-list-item" key={topic.id}>
                      <span>
                        {topic.title} · {t(`topicStatus.${topic.status}`)}
                      </span>
                      {topic.status === "pending" && !module.archivedAt ? (
                        <button
                          className="button button-secondary"
                          onClick={() => {
                            onStartTopic(topic.id);
                            setActiveTopicId(topic.id);
                          }}
                          type="button"
                        >
                          {t("startTopic")}
                        </button>
                      ) : null}
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="form-description">{t("moduleNoTopics")}</p>
      )}
      {activeTopicId ? (
        <LessonViewer
          enabledProviders={enabledProviders}
          moduleId={module.id}
          topicId={activeTopicId}
          topicTitle={
            module.topics.find((topic) => topic.id === activeTopicId)?.title ??
            ""
          }
        />
      ) : null}
      <div className="form-actions">
        <button
          className="button button-secondary"
          onClick={onEdit}
          type="button"
        >
          {t("editModule")}
        </button>
        <button
          className="button button-secondary"
          onClick={onArchive}
          type="button"
        >
          {module.archivedAt ? t("unarchiveModule") : t("archiveModule")}
        </button>
        <button
          className="button button-danger"
          onClick={onDelete}
          type="button"
        >
          {t("deleteModule")}
        </button>
        {!module.archivedAt ? (
          <button
            className="button button-primary"
            onClick={onToggleCreator}
            type="button"
          >
            {creatorOpen ? t("closeTopicCreator") : t("openTopicCreator")}
          </button>
        ) : null}
      </div>
      {creatorOpen ? (
        <TopicCreator
          enabledProviders={enabledProviders}
          enabledTopicModes={enabledTopicModes}
          moduleId={module.id}
          onCreated={onTopicsCreated}
        />
      ) : null}
    </article>
  );
}
