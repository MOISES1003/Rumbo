import {
  moduleColorSchema,
  moduleIconSchema,
  type StudyModuleInput,
} from "@rumbo/core";
import { z } from "zod";

export const moduleViewSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  objective: z.string(),
  icon: moduleIconSchema,
  color: moduleColorSchema,
  archivedAt: z.string().nullable(),
  topics: z.array(
    z.object({
      id: z.string().uuid(),
      parentId: z.string().uuid().nullable(),
      title: z.string(),
      description: z.string(),
      mode: z.enum(["full", "quick", "imported"]),
      status: z.enum(["pending", "active", "completed"]),
      position: z.number(),
    }),
  ),
  progress: z.number().min(0).max(100),
});

export const modulesResponseSchema = z.object({
  modules: z.array(moduleViewSchema),
});
export type ModuleView = z.infer<typeof moduleViewSchema>;

export const blankStudyModule: StudyModuleInput = {
  title: "",
  description: "",
  objective: "",
  icon: "book",
  color: "primary",
};
