// Single, typed entry point for environment configuration. Anything reading
// `import.meta.env` directly elsewhere is a smell — route it through here.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export const env = {
  apiBaseUrl: API_BASE_URL,
  apiPrefix: "/api",
} as const;
