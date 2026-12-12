"use client";

import type { StudyModuleInput } from "@rumbo/core";
import { moduleColorSchema, moduleIconSchema } from "@rumbo/core";
import { useTranslations } from "next-intl";
import type { Dispatch, FormEvent, SetStateAction } from "react";

interface StudyModuleFormProps {
  readonly value: StudyModuleInput;
  readonly onChange: Dispatch<SetStateAction<StudyModuleInput>>;
  readonly editing: boolean;
  readonly pending: boolean;
  readonly activeCount: number;
  readonly maximumActiveModules: number;
  readonly error: string;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onCancel: () => void;
}

export function StudyModuleForm({
  value,
  onChange,
  editing,
  pending,
  activeCount,
  maximumActiveModules,
  error,
  onSubmit,
  onCancel,
}: StudyModuleFormProps) {
  const t = useTranslations("Dashboard");

  return (
    <form className="form-card module-form" onSubmit={onSubmit}>
      <h3 className="form-title">
        {editing ? t("editModule") : t("createModule")}
      </h3>
      <label className="form-label">
        {t("moduleTitle")}
        <input
          className="form-control"
          maxLength={120}
          onChange={(event) =>
            onChange((current) => ({ ...current, title: event.target.value }))
          }
          required
          value={value.title}
        />
      </label>
      <label className="form-label">
        {t("moduleDescription")}
        <textarea
          className="form-control form-textarea"
          maxLength={500}
          onChange={(event) =>
            onChange((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          value={value.description}
        />
      </label>
      <label className="form-label">
        {t("moduleObjective")}
        <textarea
          className="form-control form-textarea"
          maxLength={500}
          onChange={(event) =>
            onChange((current) => ({
              ...current,
              objective: event.target.value,
            }))
          }
          value={value.objective}
        />
      </label>
      <label className="form-label">
        {t("moduleIcon")}
        <select
          className="form-control"
          onChange={(event) => {
            const parsed = moduleIconSchema.safeParse(event.target.value);
            if (parsed.success) {
              onChange((current) => ({ ...current, icon: parsed.data }));
            }
          }}
          value={value.icon}
        >
          {moduleIconSchema.options.map((icon) => (
            <option key={icon} value={icon}>
              {t(`moduleIcons.${icon}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="form-label">
        {t("moduleColor")}
        <select
          className="form-control"
          onChange={(event) => {
            const parsed = moduleColorSchema.safeParse(event.target.value);
            if (parsed.success) {
              onChange((current) => ({ ...current, color: parsed.data }));
            }
          }}
          value={value.color}
        >
          {moduleColorSchema.options.map((color) => (
            <option key={color} value={color}>
              {t(`moduleColors.${color}`)}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button
          className="button button-primary"
          disabled={
            pending || (!editing && activeCount >= maximumActiveModules)
          }
          type="submit"
        >
          {pending
            ? t("savingModule")
            : editing
              ? t("saveModule")
              : t("createModule")}
        </button>
        {editing ? (
          <button
            className="button button-secondary"
            onClick={onCancel}
            type="button"
          >
            {t("cancelEdit")}
          </button>
        ) : null}
      </div>
    </form>
  );
}
