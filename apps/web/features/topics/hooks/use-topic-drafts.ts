import { useMutation } from "@tanstack/react-query";
import type { TopicProposal } from "@rumbo/core/client";
import { confirmTopicDraft, createTopicDraft } from "../api/topics-api";

export function useCreateTopicDraft() {
  return useMutation({
    mutationFn: createTopicDraft,
  });
}

export function useConfirmTopicDraft() {
  return useMutation({
    mutationFn: ({ id, proposal }: { id: string; proposal: TopicProposal }) => confirmTopicDraft(id, proposal),
  });
}
