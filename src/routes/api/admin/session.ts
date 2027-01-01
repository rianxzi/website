import { createFileRoute } from "@tanstack/react-router";
import { adminSession } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: async ({ request }) => adminSession(request),
      POST: async ({ request }) => adminSession(request),
      DELETE: async ({ request }) => adminSession(request),
    },
  },
});
