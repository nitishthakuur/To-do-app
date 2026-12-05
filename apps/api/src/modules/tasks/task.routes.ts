import { Router } from "express";
import { validateBody } from "../../middleware/validate-body.js";
import { requireAuth } from "../auth/auth.middleware.js";
import * as taskController from "./task.controller.js";
import {
  createTaskSchema,
  setTaskCompletionSchema,
  updateTaskSchema,
} from "./task.schemas.js";

export const taskRouter = Router();

taskRouter.use(requireAuth);
taskRouter.get("/", taskController.listTasks);
taskRouter.post("/", validateBody(createTaskSchema), taskController.createTask);
taskRouter.get("/:taskId", taskController.getTask);
taskRouter.patch(
  "/:taskId/completion",
  validateBody(setTaskCompletionSchema),
  taskController.setTaskCompletion,
);
taskRouter.patch(
  "/:taskId",
  validateBody(updateTaskSchema),
  taskController.updateTask,
);
taskRouter.delete("/:taskId", taskController.deleteTask);
