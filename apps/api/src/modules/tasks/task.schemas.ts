import { z } from "zod";

const dueDateSchema = z.iso.datetime({ offset: true });

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  dueDate: dueDateSchema.optional().nullable(),
  categoryId: z.string().min(1).optional().nullable(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    dueDate: dueDateSchema.optional().nullable(),
    categoryId: z.string().min(1).optional().nullable(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const setTaskCompletionSchema = z.object({
  isCompleted: z.boolean(),
});

const searchSchema = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((value) => (value ? value : undefined));

export const taskListQuerySchema = z
  .object({
    search: searchSchema,
    status: z.enum(["all", "completed", "incomplete"]).default("all"),
    priority: z.enum(["all", "LOW", "MEDIUM", "HIGH"]).default("all"),
    categoryId: z.string().min(1).optional(),
    dueFrom: z.iso.date().optional(),
    dueTo: z.iso.date().optional(),
    sortBy: z.enum(["createdAt", "dueDate", "priority", "title"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .superRefine((query, context) => {
    if (query.dueFrom && query.dueTo && query.dueFrom > query.dueTo) {
      context.addIssue({
        code: "custom",
        path: ["dueTo"],
        message: "dueTo must be on or after dueFrom.",
      });
    }
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;
