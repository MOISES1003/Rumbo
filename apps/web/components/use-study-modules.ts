"use client";

import type { StudyModuleInput } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  blankStudyModule,
  type ModuleView,
  modulesResponseSchema,
} from "@/components/study-module-types";

export function useStudyModules() {
  const t = useTranslations("Dashboard");
  const [modules, setModules] = useState<ModuleView[]>([]);
  const [moduleForm, setModuleForm] =
    useState<StudyModuleInput>(blankStudyModule);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [openCreatorId, setOpenCreatorId] = useState<string | null>(null);

  const loadModules = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const response = await fetch("/api/study-modules");
      const parsed = modulesResponseSchema.safeParse(await response.json());
      if (!response.ok || !parsed.success) {
        setLoadFailed(true);
        return;
      }
      setModules(parsed.data.modules);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  const activeCount = modules.filter((module) => !module.archivedAt).length;

  async function saveModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        editingId
          ? `/api/study-modules/${encodeURIComponent(editingId)}`
          : "/api/study-modules",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(moduleForm),
        },
      );
      if (!response.ok) {
        setError(
          response.status === 409
            ? t("moduleLimitReached")
            : t("moduleSaveFailed"),
        );
        return;
      }
      setModuleForm(blankStudyModule);
      setEditingId(null);
      await loadModules();
    } catch {
      setError(t("moduleSaveFailed"));
    } finally {
      setPending(false);
    }
  }

  async function toggleArchive(module: ModuleView) {
    setError("");
    try {
      const response = await fetch(
        `/api/study-modules/${encodeURIComponent(module.id)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ archived: !module.archivedAt }),
        },
      );
      if (!response.ok) {
        setError(
          response.status === 409
            ? t("moduleLimitReached")
            : t("moduleSaveFailed"),
        );
        return;
      }
      await loadModules();
    } catch {
      setError(t("moduleSaveFailed"));
    }
  }

  async function deleteModule(module: ModuleView) {
    if (!window.confirm(t("confirmModuleDeletion", { title: module.title }))) {
      return;
    }
    setError("");
    try {
      const response = await fetch(
        `/api/study-modules/${encodeURIComponent(module.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError(t("moduleDeleteFailed"));
        return;
      }
      setModules((current) => current.filter((item) => item.id !== module.id));
    } catch {
      setError(t("moduleDeleteFailed"));
    }
  }

  async function moveModule(module: ModuleView, offset: number) {
    const index = modules.findIndex((item) => item.id === module.id);
    const target = index + offset;
    if (target < 0 || target >= modules.length) return;
    const reordered = [...modules];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    setError("");
    try {
      const response = await fetch("/api/study-modules/reorder", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setError(t("moduleSaveFailed"));
        return;
      }
      setModules(reordered);
    } catch {
      setError(t("moduleSaveFailed"));
    }
  }

  async function startTopic(moduleId: string, topicId: string) {
    setError("");
    try {
      const response = await fetch(
        `/api/study-modules/${encodeURIComponent(moduleId)}/topics/${encodeURIComponent(topicId)}/start`,
        { method: "POST" },
      );
      if (!response.ok) {
        setError(t("topicStartFailed"));
        return;
      }
      await loadModules();
    } catch {
      setError(t("topicStartFailed"));
    }
  }

  function startEditing(module: ModuleView) {
    setEditingId(module.id);
    setModuleForm({
      title: module.title,
      description: module.description,
      objective: module.objective,
      icon: module.icon,
      color: module.color,
    });
  }

  return {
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
  };
}
