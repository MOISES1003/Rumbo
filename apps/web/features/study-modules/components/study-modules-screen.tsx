"use client";

import { useEffect, useState } from "react";
import type { StudyModuleInput, StudyModuleRecord } from "@rumbo/core";
import messages from "../../../messages/es.json";
import {
  useArchiveStudyModule,
  useCreateStudyModule,
  useDeleteStudyModule,
  useStudyModules,
  useUpdateStudyModule,
} from "../hooks/use-study-modules";
import { StudyModuleCard } from "./study-module-card";
import { StudyModuleForm } from "./study-module-form";

const emptyForm: StudyModuleInput = { title: "", description: "", objective: "", icon: "book-open", color: "violet" };

/**
 * Container for the modules list (M4): owns UI state and mutations.
 * Server data lives in TanStack Query; this component only composes views.
 */
export function StudyModulesScreen({ initialModules }: { initialModules?: StudyModuleRecord[] }) {
  const copy = messages.modules;
  const [editingModule, setEditingModule] = useState<StudyModuleRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [actionError, setActionError] = useState("");

  const { data: modules = [], isLoading, error: queryError } = useStudyModules(initialModules);
  const createModule = useCreateStudyModule();
  const updateModule = useUpdateStudyModule();
  const archiveModule = useArchiveStudyModule();
  const deleteModule = useDeleteStudyModule();
  const isSaving = createModule.isPending || updateModule.isPending;

  useEffect(() => {
    if (queryError?.message === "UNAUTHENTICATED") window.location.assign("/login");
  }, [queryError]);

  function openCreate() {
    setEditingModule(null);
    setShowForm(true);
    setActionError("");
  }

  function openEdit(module: StudyModuleRecord) {
    setEditingModule(module);
    setShowForm(true);
    setActionError("");
  }

  function handleSubmit(values: StudyModuleInput) {
    setActionError("");
    const onSuccess = () => {
      setShowForm(false);
      setEditingModule(null);
    };
    const onError = () => setActionError(copy.error);
    if (editingModule) {
      updateModule.mutate({ id: editingModule.id, input: values }, { onSuccess, onError });
    } else {
      createModule.mutate(values, { onSuccess, onError });
    }
  }

  function handleArchive(id: string) {
    if (!window.confirm(copy.archiveConfirmation)) return;
    setActionError("");
    archiveModule.mutate(id, { onError: () => setActionError(copy.error) });
  }

  function handleDelete(id: string) {
    if (!window.confirm(copy.deleteConfirmation)) return;
    setActionError("");
    deleteModule.mutate(id, { onError: () => setActionError(copy.error) });
  }

  const iconOptions = Object.entries(copy.icons).map(([value, label]) => ({ value: value as StudyModuleInput["icon"], label }));
  const colorOptions = Object.entries(copy.colors).map(([value, label]) => ({ value: value as StudyModuleInput["color"], label }));
  const errorText = actionError || (queryError && queryError.message !== "UNAUTHENTICATED" ? copy.error : "");
  const formInitialValues: StudyModuleInput = editingModule
    ? {
        title: editingModule.title,
        description: editingModule.description,
        objective: editingModule.objective,
        icon: editingModule.icon,
        color: editingModule.color,
      }
    : emptyForm;

  return (
    <>
      <div className="modules-header">
        <p className="eyebrow">{copy.eyebrow}</p>
        <div className="modules-title-row">
          <div>
            <h1>{copy.title}</h1>
            <p className="muted">{copy.description}</p>
          </div>
          <button className="button" onClick={openCreate} type="button">
            {copy.new}
          </button>
        </div>
      </div>

      {showForm && (
        <StudyModuleForm
          key={editingModule?.id ?? "new"}
          labels={{
            title: copy.title,
            create: copy.create,
            edit: copy.edit,
            titleField: copy.titleField,
            iconField: copy.iconField,
            descriptionField: copy.descriptionField,
            objectiveField: copy.objectiveField,
            colorField: copy.colorField,
            cancel: copy.cancel,
            loading: messages.auth.common.loading,
          }}
          iconOptions={iconOptions}
          colorOptions={colorOptions}
          initialValues={formInitialValues}
          isEditing={Boolean(editingModule)}
          isSaving={isSaving}
          onSubmit={handleSubmit}
          onCancel={() => setShowForm(false)}
        />
      )}

      {errorText && (
        <p className="form-error" role="alert">
          {errorText}
        </p>
      )}

      {isLoading ? (
        <p className="muted">{messages.auth.common.loading}</p>
      ) : modules.length === 0 ? (
        <section className="empty-card">
          <h2>{copy.empty}</h2>
          <button className="button" onClick={openCreate} type="button">
            {copy.new}
          </button>
        </section>
      ) : (
        <section className="module-grid" aria-label={copy.title}>
          {modules.map((module) => (
            <StudyModuleCard
              key={module.id}
              module={module}
              labels={{
                edit: copy.edit,
                map: copy.map,
                archive: copy.archive,
                delete: copy.delete,
                progress: copy.progress,
                noTopics: copy.noTopics,
                iconLabel: copy.icons[module.icon],
              }}
              onEdit={openEdit}
              onArchive={handleArchive}
              onDelete={handleDelete}
            />
          ))}
        </section>
      )}
    </>
  );
}
