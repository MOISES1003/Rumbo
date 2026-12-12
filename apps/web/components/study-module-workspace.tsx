"use client";

import type { AIProviderId, TopicCreationMode } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { StudyModuleCard } from "@/components/study-module-card";
import { StudyModuleForm } from "@/components/study-module-form";
import { blankStudyModule } from "@/components/study-module-types";
import { useStudyModules } from "@/components/use-study-modules";

interface StudyModuleWorkspaceProps {
  readonly enabledProviders: readonly AIProviderId[];
  readonly enabledTopicModes: readonly TopicCreationMode[];
  readonly maximumActiveModules: number;
}

export function StudyModuleWorkspace({
  enabledProviders,
  enabledTopicModes,
  maximumActiveModules,
}: StudyModuleWorkspaceProps) {
  const t = useTranslations("Dashboard");
  const {
    activeCount,
    deleteModule,
    editingId,
    error,
    loadFailed,
    loading,
    loadModules,
    modules,
    moduleForm,
    moveModule,
    openCreatorId,
    pending,
    saveModule,
    setEditingId,
    setModuleForm,
    setOpenCreatorId,
    startEditing,
    startTopic,
    toggleArchive,
  } = useStudyModules();

  return (
    <section
      className="module-workspace"
      aria-labelledby="module-workspace-title"
    >
      <header className="module-workspace-header">
        <div>
          <p className="eyebrow">{t("modulesEyebrow")}</p>
          <h2 className="form-title" id="module-workspace-title">
            {t("modulesTitle")}
          </h2>
          <p className="form-description">
            {t("modulesDescription", {
              active: activeCount,
              maximum: maximumActiveModules,
            })}
          </p>
        </div>
      </header>
      <StudyModuleForm
        activeCount={activeCount}
        editing={editingId !== null}
        error={error}
        maximumActiveModules={maximumActiveModules}
        onCancel={() => {
          setEditingId(null);
          setModuleForm(blankStudyModule);
        }}
        onChange={setModuleForm}
        onSubmit={saveModule}
        pending={pending}
        value={moduleForm}
      />
      {loading ? (
        <p className="form-description" role="status">
          {t("loadingModules")}
        </p>
      ) : loadFailed ? (
        <div className="auth-action">
          <p className="form-error" role="alert">
            {t("modulesLoadFailed")}
          </p>
          <button
            className="button button-secondary"
            onClick={() => void loadModules()}
            type="button"
          >
            {t("retry")}
          </button>
        </div>
      ) : modules.length === 0 ? (
        <p className="empty-state">{t("noModules")}</p>
      ) : (
        <div className="module-grid">
          {modules.map((module, index) => (
            <StudyModuleCard
              creatorOpen={openCreatorId === module.id}
              enabledProviders={enabledProviders}
              enabledTopicModes={enabledTopicModes}
              isFirst={index === 0}
              isLast={index === modules.length - 1}
              key={module.id}
              module={module}
              onArchive={() => void toggleArchive(module)}
              onDelete={() => void deleteModule(module)}
              onEdit={() => startEditing(module)}
              onMove={(offset) => void moveModule(module, offset)}
              onStartTopic={(topicId) => void startTopic(module.id, topicId)}
              onToggleCreator={() =>
                setOpenCreatorId((current) =>
                  current === module.id ? null : module.id,
                )
              }
              onTopicsCreated={() => {
                setOpenCreatorId(null);
                void loadModules();
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
