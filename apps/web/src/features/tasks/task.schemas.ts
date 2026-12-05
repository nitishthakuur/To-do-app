import { z } from "zod";

export const taskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH"]);

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  priority: taskPrioritySchema,
  dueDate: z.iso.datetime().nullable(),
  isCompleted: z.boolean(),
  categoryId: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string() }).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const taskListResponseSchema = z.object({
  data: z.array(taskSchema),
  pagination: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  }),
});

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title.").max(200),
  description: z.string().trim().max(2000, "Description is too long."),
  priority: taskPrioritySchema,
  dueDate: z.union([z.literal(""), z.iso.date()]),
  categoryId: z.string(),
});

export type Task = z.infer<typeof taskSchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority: TaskFormValues["priority"];
  dueDate: string | null;
  categoryId: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  priority?: TaskFormValues["priority"];
  dueDate?: string | null;
  categoryId?: string | null;
}
