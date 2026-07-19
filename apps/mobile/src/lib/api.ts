import { createApiClient } from "@task/api-client";

export const api = createApiClient(
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787",
);
