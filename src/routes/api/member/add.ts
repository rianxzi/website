import { createFileRoute } from "@tanstack/react-router";
import { memberAdd } from "@/lib/token-server/api.server";

export const Route = createFileRoute("/api/member/add")({
  server: {
    handlers: {
      POST: async ({ request }) => memberAdd(request),
    },
  },
});
