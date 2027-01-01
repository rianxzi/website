import { createFileRoute } from "@tanstack/react-router";
import { checkToken } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/tokens")({
  server: {
    handlers: {
      GET: async ({ request }) => checkToken(request),
      POST: async ({ request }) => checkToken(request),
    },
  },
});
