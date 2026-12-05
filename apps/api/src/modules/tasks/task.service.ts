import { Prisma } from "@prisma/client";
import { prisma } from "../../prisma/client.js";
import { HttpError } from "../../utils/http-error.js";
import type {
  CreateTaskInput,
  TaskListQuery,
  UpdateTaskInput,
} from "./task.schemas.js";

const taskSelect = {
  id: true,
  title: true,
  description: true,
  priority: true,
  dueDate: true,
  isCompleted: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      name: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskSelect;

const notFoundError = () =>
  new HttpError(404, "TASK_NOT_FOUND", "The requested task was not found.");

async function ensureCategoryBelongsToUser(
  userId: string,
  categoryId: string | null,
): Promise<void> {
  if (categoryId === null) {
    return;
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true },
  });

  if (!category) {
    throw new HttpError(
      404,
      "CATEGORY_NOT_FOUND",
      "The requested category was not found.",
    );
  }
}

export async function listTasks(userId: string, query: TaskListQuery) {
  const where: Prisma.TaskWhereInput = { userId };

  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ];
  }
  if (query.status === "completed") where.isCompleted = true;
  if (query.status === "incomplete") where.isCompleted = false;
  if (query.priority !== "all") where.priority = query.priority;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.dueFrom || query.dueTo) {
    const dueDate: Prisma.DateTimeFilter = {};
    if (query.dueFrom) {
      dueDate.gte = new Date(`${query.dueFrom}T00:00:00.000Z`);
    }
    if (query.dueTo) {
      const exclusiveEnd = new Date(`${query.dueTo}T00:00:00.000Z`);
      exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
      dueDate.lt = exclusiveEnd;
    }
    where.dueDate = dueDate;
  }

  const primaryOrder: Prisma.TaskOrderByWithRelationInput =
    query.sortBy === "dueDate"
      ? { dueDate: { sort: query.sortOrder, nulls: "last" } }
      : { [query.sortBy]: query.sortOrder };
  const orderBy: Prisma.TaskOrderByWithRelationInput[] = [
    primaryOrder,
    { id: "asc" },
  ];
  const skip = (query.page - 1) * query.pageSize;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      skip,
      take: query.pageSize,
      select: taskSelect,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    data: tasks,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
    },
  };
}

export async function getTask(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    select: taskSelect,
  });

  if (!task) {
    throw notFoundError();
  }

  return task;
}

export async function createTask(userId: string, input: CreateTaskInput) {
  await ensureCategoryBelongsToUser(userId, input.categoryId ?? null);

  return prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      priority: input.priority,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      categoryId: input.categoryId ?? null,
      userId,
    },
    select: taskSelect,
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
) {
  const data: Prisma.TaskUncheckedUpdateManyInput = {};

  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.dueDate !== undefined) {
    data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  }
  if (input.categoryId !== undefined) {
    await ensureCategoryBelongsToUser(userId, input.categoryId);
    data.categoryId = input.categoryId;
  }

  const result = await prisma.task.updateMany({
    where: { id: taskId, userId },
    data,
  });

  if (result.count === 0) {
    throw notFoundError();
  }

  return getTask(userId, taskId);
}

export async function setTaskCompletion(
  userId: string,
  taskId: string,
  isCompleted: boolean,
) {
  const result = await prisma.task.updateMany({
    where: { id: taskId, userId },
    data: { isCompleted },
  });

  if (result.count === 0) {
    throw notFoundError();
  }

  return getTask(userId, taskId);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const result = await prisma.task.deleteMany({
    where: { id: taskId, userId },
  });

  if (result.count === 0) {
    throw notFoundError();
  }
}
