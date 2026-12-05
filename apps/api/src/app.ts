import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { categoryRouter } from "./modules/categories/category.routes.js";
import { taskRouter } from "./modules/tasks/task.routes.js";
import { prisma } from "./prisma/client.js";
import { HttpError } from "./utils/http-error.js";

export const app = express();

app.use(
  cors({
    origin: env.WEB_ORIGIN,
  }),
);
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/tasks", taskRouter);

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
});

app.get("/api/health/database", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;

  response.status(200).json({
    data: {
      status: "connected",
    },
  });
});

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested route was not found.",
    },
  });
});

app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof HttpError) {
      response.status(error.statusCode).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    if (env.NODE_ENV !== "test") {
      console.error(error);
    }

    response.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  },
);
