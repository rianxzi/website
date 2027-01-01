import { createFileRoute } from "@tanstack/react-router";
import { memberState } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/member/status")({
  server: {
    handlers: {
      GET: async ({ request }) => memberState(request),
    },
  },
});
