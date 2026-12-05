import {
  apiRequest,
  apiRequestNoContent,
  apiRequestWithEnvelope,
} from "../../lib/api-client";
import {
  taskListResponseSchema,
  taskSchema,
  type CreateTaskInput,
  type UpdateTaskInput,
} from "./task.schemas";

export interface TaskListParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: "all" | "completed" | "incomplete";
  priority?: "all" | "LOW" | "MEDIUM" | "HIGH";
  categoryId?: string;
  dueFrom?: string;
  dueTo?: string;
  sortBy?: "createdAt" | "dueDate" | "priority" | "title";
  sortOrder?: "asc" | "desc";
}

export const taskApi = {
  list(accessToken: string, params: TaskListParams) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        query.set(key, String(value));
      }
    });

    return apiRequestWithEnvelope(
      `tasks?${query.toString()}`,
      taskListResponseSchema,
      { method: "GET" },
      accessToken,
    );
  },

  create(accessToken: string, input: CreateTaskInput) {
    return apiRequest(
      "tasks",
      taskSchema,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      accessToken,
    );
  },

  update(accessToken: string, taskId: string, input: UpdateTaskInput) {
    return apiRequest(
      `tasks/${encodeURIComponent(taskId)}`,
      taskSchema,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
      accessToken,
    );
  },

  setCompletion(accessToken: string, taskId: string, isCompleted: boolean) {
    return apiRequest(
      `tasks/${encodeURIComponent(taskId)}/completion`,
      taskSchema,
      {
        method: "PATCH",
        body: JSON.stringify({ isCompleted }),
      },
      accessToken,
    );
  },

  delete(accessToken: string, taskId: string) {
    return apiRequestNoContent(
      `tasks/${encodeURIComponent(taskId)}`,
      { method: "DELETE" },
      accessToken,
    );
  },
};
