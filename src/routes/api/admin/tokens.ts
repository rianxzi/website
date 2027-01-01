import { createFileRoute } from "@tanstack/react-router";
import { adminTokens } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/admin/tokens")({
  server: {
    handlers: {
      GET: async ({ request }) => adminTokens(request),
      POST: async ({ request }) => adminTokens(request),
      DELETE: async ({ request }) => adminTokens(request),
    },
  },
});
