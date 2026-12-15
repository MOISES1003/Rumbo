"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { moduleInputSchema, type StudyModuleInput } from "@rumbo/core/client";
import { useForm } from "react-hook-form";

export interface StudyModuleFormLabels {
  title: string;
  create: string;
  edit: string;
  titleField: string;
  iconField: string;
  descriptionField: string;
  objectiveField: string;
  colorField: string;
  cancel: string;
  loading: string;
}

type SelectOption<Value extends string> = { value: Value; label: string };

/** Create/edit form for a study module (M4). Owns RHF state; submission goes to the container. */
export function StudyModuleForm({
  labels,
  iconOptions,
  colorOptions,
  initialValues,
  isEditing,
  isSaving,
  onSubmit,
  onCancel,
}: {
  labels: StudyModuleFormLabels;
  iconOptions: SelectOption<StudyModuleInput["icon"]>[];
  colorOptions: SelectOption<StudyModuleInput["color"]>[];
  initialValues: StudyModuleInput;
  isEditing: boolean;
  isSaving: boolean;
  onSubmit: (values: StudyModuleInput) => void;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudyModuleInput>({
    resolver: zodResolver(moduleInputSchema),
    defaultValues: initialValues,
  });

  return (
    <form className="module-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2>{isEditing ? labels.edit : labels.create}</h2>
      <div className="profile-grid">
        <div className="field">
          <label htmlFor="module-title">{labels.titleField}</label>
          <input id="module-title" maxLength={120} {...register("title")} />
          {errors.title && <p className="form-error" role="alert">{errors.title.message}</p>}
        </div>
        <div className="field">
          <label htmlFor="module-icon">{labels.iconField}</label>
          <select id="module-icon" {...register("icon")}>
            {iconOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="module-description">{labels.descriptionField}</label>
        <textarea id="module-description" maxLength={500} {...register("description")} />
      </div>
      <div className="field">
        <label htmlFor="module-objective">{labels.objectiveField}</label>
        <textarea id="module-objective" maxLength={500} {...register("objective")} />
      </div>
      <div className="field">
        <label htmlFor="module-color">{labels.colorField}</label>
        <select id="module-color" {...register("color")}>
          {colorOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="form-actions">
        <button className="button" disabled={isSaving} type="submit">
          {isSaving ? labels.loading : isEditing ? labels.edit : labels.create}
        </button>
        <button className="button secondary" onClick={onCancel} type="button">
          {labels.cancel}
        </button>
      </div>
    </form>
  );
}
