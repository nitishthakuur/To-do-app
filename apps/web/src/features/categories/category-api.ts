import { z } from "zod";
import { apiRequest, apiRequestNoContent } from "../../lib/api-client";
import { categorySchema, type Category } from "./category.schemas";

const categoryListSchema = z.array(categorySchema);

export const categoryApi = {
  list(accessToken: string): Promise<Category[]> {
    return apiRequest(
      "categories",
      categoryListSchema,
      { method: "GET" },
      accessToken,
    );
  },

  create(accessToken: string, name: string): Promise<Category> {
    return apiRequest(
      "categories",
      categorySchema,
      {
        method: "POST",
        body: JSON.stringify({ name }),
      },
      accessToken,
    );
  },

  update(
    accessToken: string,
    categoryId: string,
    name: string,
  ): Promise<Category> {
    return apiRequest(
      `categories/${encodeURIComponent(categoryId)}`,
      categorySchema,
      {
        method: "PATCH",
        body: JSON.stringify({ name }),
      },
      accessToken,
    );
  },

  delete(accessToken: string, categoryId: string): Promise<void> {
    return apiRequestNoContent(
      `categories/${encodeURIComponent(categoryId)}`,
      { method: "DELETE" },
      accessToken,
    );
  },
};
