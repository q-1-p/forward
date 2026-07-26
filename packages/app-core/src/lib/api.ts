import { createApiClient } from "@task/api-client";
import { clearToken, getToken } from "./auth";

export const api = createApiClient(
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787",
  {
    getToken,
    onUnauthorized: () => {
      clearToken();
      window.location.reload();
    },
  },
);
