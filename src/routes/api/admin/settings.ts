import { createFileRoute } from "@tanstack/react-router";
import { adminSettings } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/admin/settings")({
  server: {
    handlers: {
      GET: async ({ request }) => adminSettings(request),
      POST: async ({ request }) => adminSettings(request),
    },
  },
});
