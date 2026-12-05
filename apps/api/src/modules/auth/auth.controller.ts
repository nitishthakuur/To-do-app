import type { RequestHandler } from "express";
import * as authService from "./auth.service.js";

export const register: RequestHandler = async (request, response) => {
  const result = await authService.register(request.body);
  response.status(201).json({ data: result });
};

export const login: RequestHandler = async (request, response) => {
  const result = await authService.login(request.body);
  response.status(200).json({ data: result });
};

export const getCurrentUser: RequestHandler = async (request, response) => {
  const userId = request.auth?.userId;

  if (!userId) {
    response.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    return;
  }

  const user = await authService.getCurrentUser(userId);
  response.status(200).json({ data: { user } });
};
