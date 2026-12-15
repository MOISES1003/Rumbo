"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { moduleInputSchema, type StudyModuleInput } from "@rumbo/core/client";
import { useForm } from "react-hook-form";
import { Button, Select, Textarea, TextField } from "@rumbo/ui";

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
        <TextField id="module-title" label={labels.titleField} maxLength={120} error={errors.title?.message} {...register("title")} />
        <Select id="module-icon" label={labels.iconField} {...register("icon")}>
          {iconOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      <Textarea id="module-description" label={labels.descriptionField} maxLength={500} {...register("description")} />
      <Textarea id="module-objective" label={labels.objectiveField} maxLength={500} {...register("objective")} />
      <Select id="module-color" label={labels.colorField} {...register("color")}>
        {colorOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <div className="form-actions">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? labels.loading : isEditing ? labels.edit : labels.create}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
