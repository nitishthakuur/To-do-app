import { z } from "zod";

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

const apiBaseUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
  .replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function sendRequest(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(
      `${apiBaseUrl}/${path.replace(/^\/+/, "")}`,
      { ...options, headers },
    );
  } catch {
    throw new ApiError(
      "Could not reach the server. Check your connection and try again.",
      0,
      "NETWORK_ERROR",
    );
  }

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const parsedError = apiErrorSchema.safeParse(payload);
    throw new ApiError(
      parsedError.success
        ? parsedError.data.error.message
        : "The request could not be completed.",
      response.status,
      parsedError.success ? parsedError.data.error.code : "REQUEST_FAILED",
    );
  }

  return response;
}

export async function apiRequest<TSchema extends z.ZodType>(
  path: string,
  responseSchema: TSchema,
  options: RequestInit = {},
  accessToken?: string,
): Promise<z.infer<TSchema>> {
  const response = await sendRequest(path, options, accessToken);
  const payload: unknown = await response.json().catch(() => null);
  const parsedEnvelope = z
    .object({ data: z.unknown() })
    .safeParse(payload);
  if (!parsedEnvelope.success) {
    throw new ApiError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  const parsedData = responseSchema.safeParse(parsedEnvelope.data.data);
  if (!parsedData.success) {
    throw new ApiError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return parsedData.data;
}

export async function apiRequestWithEnvelope<TSchema extends z.ZodType>(
  path: string,
  responseSchema: TSchema,
  options: RequestInit = {},
  accessToken?: string,
): Promise<z.infer<TSchema>> {
  const response = await sendRequest(path, options, accessToken);
  const payload: unknown = await response.json().catch(() => null);
  const parsedResponse = responseSchema.safeParse(payload);

  if (!parsedResponse.success) {
    throw new ApiError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return parsedResponse.data;
}

export async function apiRequestNoContent(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<void> {
  const response = await sendRequest(path, options, accessToken);
  if (response.status !== 204) {
    throw new ApiError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }
}
