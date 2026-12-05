import type { Request } from "express";
import { HttpError } from "../utils/http-error.js";

export function getAuthenticatedUserId(request: Request): string {
  const userId = request.auth?.userId;
  if (!userId) {
    throw new HttpError(401, "UNAUTHORIZED", "Authentication is required.");
  }
  return userId;
}
