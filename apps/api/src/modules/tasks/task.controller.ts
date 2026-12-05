import type { Request, RequestHandler } from "express";
import * as taskService from "./task.service.js";
import { getAuthenticatedUserId } from "../../middleware/authenticated-user.js";
import { sendValidationError } from "../../middleware/send-validation-error.js";
import { HttpError } from "../../utils/http-error.js";
import { taskListQuerySchema } from "./task.schemas.js";

const getTaskId = (request: Request): string => {
  const taskId = request.params.taskId;
  if (typeof taskId !== "string" || taskId.length === 0) {
    throw new HttpError(400, "INVALID_TASK_ID", "A valid task ID is required.");
  }
  return taskId;
};

export const listTasks: RequestHandler = async (request, response) => {
  const query = taskListQuerySchema.safeParse(request.query);
  if (!query.success) {
    sendValidationError(response, query.error.issues);
    return;
  }

  const result = await taskService.listTasks(
    getAuthenticatedUserId(request),
    query.data,
  );
  response.status(200).json(result);
};

export const getTask: RequestHandler = async (request, response) => {
  const task = await taskService.getTask(
    getAuthenticatedUserId(request),
    getTaskId(request),
  );
  response.status(200).json({ data: task });
};

export const createTask: RequestHandler = async (request, response) => {
  const task = await taskService.createTask(
    getAuthenticatedUserId(request),
    request.body,
  );
  response.status(201).json({ data: task });
};

export const updateTask: RequestHandler = async (request, response) => {
  const task = await taskService.updateTask(
    getAuthenticatedUserId(request),
    getTaskId(request),
    request.body,
  );
  response.status(200).json({ data: task });
};

export const setTaskCompletion: RequestHandler = async (request, response) => {
  const task = await taskService.setTaskCompletion(
    getAuthenticatedUserId(request),
    getTaskId(request),
    request.body.isCompleted,
  );
  response.status(200).json({ data: task });
};

export const deleteTask: RequestHandler = async (request, response) => {
  await taskService.deleteTask(
    getAuthenticatedUserId(request),
    getTaskId(request),
  );
  response.status(204).send();
};
