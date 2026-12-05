import { Prisma } from "@prisma/client";
import { prisma } from "../../prisma/client.js";
import { HttpError } from "../../utils/http-error.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.schemas.js";

const categorySelect = {
  id: true,
  name: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CategorySelect;

const notFoundError = () =>
  new HttpError(
    404,
    "CATEGORY_NOT_FOUND",
    "The requested category was not found.",
  );

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function duplicateCategoryError(): HttpError {
  return new HttpError(
    409,
    "CATEGORY_ALREADY_EXISTS",
    "A category with this name already exists.",
  );
}

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: categorySelect,
  });
}

export async function createCategory(
  userId: string,
  input: CreateCategoryInput,
) {
  try {
    return await prisma.category.create({
      data: {
        name: input.name,
        userId,
      },
      select: categorySelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateCategoryError();
    }

    throw error;
  }
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: UpdateCategoryInput,
) {
  try {
    const result = await prisma.category.updateMany({
      where: { id: categoryId, userId },
      data: { name: input.name },
    });

    if (result.count === 0) {
      throw notFoundError();
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: categorySelect,
    });

    if (!category) {
      throw notFoundError();
    }

    return category;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateCategoryError();
    }

    throw error;
  }
}

export async function deleteCategory(
  userId: string,
  categoryId: string,
): Promise<void> {
  const result = await prisma.category.deleteMany({
    where: { id: categoryId, userId },
  });

  if (result.count === 0) {
    throw notFoundError();
  }
}
