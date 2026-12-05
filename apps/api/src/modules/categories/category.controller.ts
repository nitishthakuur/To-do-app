import type { Request, RequestHandler } from "express";
import { getAuthenticatedUserId } from "../../middleware/authenticated-user.js";
import { HttpError } from "../../utils/http-error.js";
import * as categoryService from "./category.service.js";

function getCategoryId(request: Request): string {
  const categoryId = request.params.categoryId;
  if (typeof categoryId !== "string" || categoryId.length === 0) {
    throw new HttpError(
      400,
      "INVALID_CATEGORY_ID",
      "A valid category ID is required.",
    );
  }
  return categoryId;
}

export const listCategories: RequestHandler = async (request, response) => {
  const categories = await categoryService.listCategories(
    getAuthenticatedUserId(request),
  );
  response.status(200).json({ data: categories });
};

export const createCategory: RequestHandler = async (request, response) => {
  const category = await categoryService.createCategory(
    getAuthenticatedUserId(request),
    request.body,
  );
  response.status(201).json({ data: category });
};

export const updateCategory: RequestHandler = async (request, response) => {
  const category = await categoryService.updateCategory(
    getAuthenticatedUserId(request),
    getCategoryId(request),
    request.body,
  );
  response.status(200).json({ data: category });
};

export const deleteCategory: RequestHandler = async (request, response) => {
  await categoryService.deleteCategory(
    getAuthenticatedUserId(request),
    getCategoryId(request),
  );
  response.status(204).send();
};
