import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addCredential, deleteCredential, fetchCredentials, type PublicCredential } from "../api/credentials-api";

export const credentialKeys = {
  all: ["credentials"] as const,
};

export function useCredentials(initialCredentials?: PublicCredential[]) {
  return useQuery<PublicCredential[]>({
    queryKey: credentialKeys.all,
    queryFn: fetchCredentials,
    initialData: initialCredentials,
  });
}

export function useAddCredential() {
  const queryClient = useQueryClient();
  return useMutation<PublicCredential, Error, string>({
    mutationFn: addCredential,
    onSuccess: (created) => {
      queryClient.setQueryData<PublicCredential[]>(credentialKeys.all, (prev) => (prev ? [created, ...prev] : [created]));
    },
  });
}

export function useDeleteCredential() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: deleteCredential,
    onSuccess: (_data, id) => {
      queryClient.setQueryData<PublicCredential[]>(credentialKeys.all, (prev) => (prev ? prev.filter((item) => item.id !== id) : prev));
    },
  });
}
