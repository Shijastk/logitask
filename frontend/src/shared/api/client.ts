import axios, { AxiosHeaders, type AxiosError } from "axios";
import { env } from "@/shared/config/env";
import { ApiError, type ProblemDetail } from "./types";

/**
 * Single axios instance for the whole app. Base URL targets the FastAPI server
 * with its `/api` prefix already applied, so callers use bare resource paths
 * like `client.get("/dashboard/summary")`.
 */
export const client = axios.create({
  baseURL: `${env.apiBaseUrl}${env.apiPrefix}`,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
  },
});

// Request: set JSON content-type for plain bodies, but never override the
// multipart boundary axios sets for FormData (image uploads).
client.interceptors.request.use((config) => {
  const isFormData =
    typeof FormData !== "undefined" && config.data instanceof FormData;
  if (!isFormData && config.data !== undefined) {
    const headers = AxiosHeaders.from(config.headers);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    config.headers = headers;
  }
  return config;
});

// Response: collapse every failure into a single ApiError shape the UI can rely
// on, regardless of whether it's a problem-details body, a network drop, or a
// timeout.
client.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ProblemDetail>) => {
    return Promise.reject(toApiError(error));
  }
);

function toApiError(error: AxiosError<ProblemDetail>): ApiError {
  const response = error.response;

  if (response?.data && typeof response.data === "object") {
    const problem = response.data;
    return new ApiError({
      status: problem.status ?? response.status,
      title: problem.title ?? response.statusText ?? "Request failed",
      detail: problem.detail ?? "The request could not be completed.",
      problem,
    });
  }

  if (response) {
    return new ApiError({
      status: response.status,
      title: response.statusText || "Request failed",
      detail: "The server returned an unexpected response.",
    });
  }

  if (error.code === "ECONNABORTED") {
    return new ApiError({
      status: 0,
      title: "Request timed out",
      detail: "The server took too long to respond. Please try again.",
    });
  }

  return new ApiError({
    status: 0,
    title: "Network error",
    detail: "Could not reach the server. Check your connection and try again.",
  });
}
