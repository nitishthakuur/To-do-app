import type { Response } from "express";
import type { ZodIssue } from "zod";

export function sendValidationError(
  response: Response,
  issues: readonly ZodIssue[],
): void {
  response.status(422).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "The request contains invalid fields.",
      details: issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    },
  });
}
