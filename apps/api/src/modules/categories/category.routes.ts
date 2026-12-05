import { Router } from "express";
import { validateBody } from "../../middleware/validate-body.js";
import { requireAuth } from "../auth/auth.middleware.js";
import * as categoryController from "./category.controller.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./category.schemas.js";

export const categoryRouter = Router();

categoryRouter.use(requireAuth);
categoryRouter.get("/", categoryController.listCategories);
categoryRouter.post(
  "/",
  validateBody(createCategorySchema),
  categoryController.createCategory,
);
categoryRouter.patch(
  "/:categoryId",
  validateBody(updateCategorySchema),
  categoryController.updateCategory,
);
categoryRouter.delete("/:categoryId", categoryController.deleteCategory);
