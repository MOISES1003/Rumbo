import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LearnerProfile, LearnerProfileRecord } from "@rumbo/core/client";
import { fetchProfile, saveProfile } from "../api/profile-api";

export const profileKeys = {
  all: ["profile"] as const,
};

export function useProfile(initialProfile?: LearnerProfileRecord) {
  return useQuery<LearnerProfileRecord>({
    queryKey: profileKeys.all,
    queryFn: fetchProfile,
    initialData: initialProfile,
  });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation<LearnerProfileRecord, Error, LearnerProfile>({
    mutationFn: saveProfile,
    onSuccess: (saved) => {
      queryClient.setQueryData(profileKeys.all, saved);
    },
  });
}
