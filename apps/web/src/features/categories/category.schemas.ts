import { z } from "zod";

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a category name.")
  .max(50, "Category names can be up to 50 characters.");

export type Category = z.infer<typeof categorySchema>;
