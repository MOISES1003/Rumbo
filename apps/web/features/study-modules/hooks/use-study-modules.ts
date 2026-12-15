import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StudyModuleInput, StudyModuleRecord } from "@rumbo/core";
import {
  archiveStudyModule,
  createStudyModule,
  deleteStudyModule,
  fetchStudyModules,
  updateStudyModule,
} from "../api/study-modules-api";

export const studyModuleKeys = {
  all: ["study-modules"] as const,
};

/** Server state for M4 lives only in the TanStack cache (seeded from the RSC page). */
export function useStudyModules(initialModules?: StudyModuleRecord[]) {
  return useQuery<StudyModuleRecord[]>({
    queryKey: studyModuleKeys.all,
    queryFn: fetchStudyModules,
    initialData: initialModules,
  });
}

export function useCreateStudyModule() {
  const queryClient = useQueryClient();
  return useMutation<StudyModuleRecord, Error, StudyModuleInput>({
    mutationFn: createStudyModule,
    onSuccess: (created) => {
      queryClient.setQueryData<StudyModuleRecord[]>(studyModuleKeys.all, (prev) => (prev ? [...prev, created] : [created]));
    },
  });
}

export function useUpdateStudyModule() {
  const queryClient = useQueryClient();
  return useMutation<StudyModuleRecord, Error, { id: string; input: StudyModuleInput }>({
    mutationFn: ({ id, input }) => updateStudyModule(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData<StudyModuleRecord[]>(studyModuleKeys.all, (prev) =>
        prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev,
      );
    },
  });
}

export function useArchiveStudyModule() {
  const queryClient = useQueryClient();
  return useMutation<StudyModuleRecord, Error, string>({
    mutationFn: archiveStudyModule,
    onSuccess: (_archived, id) => {
      queryClient.setQueryData<StudyModuleRecord[]>(studyModuleKeys.all, (prev) => (prev ? prev.filter((item) => item.id !== id) : prev));
    },
  });
}

export function useDeleteStudyModule() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: deleteStudyModule,
    onSuccess: (_data, id) => {
      queryClient.setQueryData<StudyModuleRecord[]>(studyModuleKeys.all, (prev) => (prev ? prev.filter((item) => item.id !== id) : prev));
    },
  });
}
