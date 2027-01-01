import { createFileRoute } from "@tanstack/react-router";
import { TokenApp } from "@/components/token-app";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <TokenApp />;
}
