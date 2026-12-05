import type { RequestHandler } from "express";
import type { z } from "zod";
import { sendValidationError } from "./send-validation-error.js";

export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (request, response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      sendValidationError(response, result.error.issues);
      return;
    }

    request.body = result.data;
    next();
  };
}
