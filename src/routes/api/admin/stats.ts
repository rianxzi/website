import { createFileRoute } from "@tanstack/react-router";
import { adminStats } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/admin/stats")({
  server: {
    handlers: {
      GET: async ({ request }) => adminStats(request),
    },
  },
});
