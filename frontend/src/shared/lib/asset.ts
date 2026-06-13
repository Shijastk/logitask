import { env } from "@/shared/config/env";

/**
 * Resolves an upload path returned by the API (e.g. `/static/uploads/x.png`)
 * into an absolute URL against the backend origin. The API serves images from
 * the server root, not the `/api` prefix, so we join against the base origin.
 * Absolute URLs and blob/data URIs are returned untouched.
 */
export function assetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${env.apiBaseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}
