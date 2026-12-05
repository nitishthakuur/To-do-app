import jwt, { type JwtPayload } from "jsonwebtoken";
import type { RequestHandler } from "express";
import { env } from "../../config/env.js";

export const requireAuth: RequestHandler = (request, response, next) => {
  const authorization = request.header("authorization");
  const match = authorization?.match(/^Bearer ([^\s]+)$/);
  const token = match?.[1];

  if (!token) {
    response.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    return;
  }

  let payload: string | JwtPayload;

  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    response.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "Authentication is required.",
      },
    });
    return;
  }

  if (typeof payload === "string" || typeof payload.sub !== "string") {
    response.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "Authentication is required.",
      },
    });
    return;
  }

  request.auth = {
    userId: payload.sub,
  };
  next();
};
