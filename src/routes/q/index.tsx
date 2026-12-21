import { createFileRoute, redirect } from "@tanstack/react-router";

// /q on its own is not a code; send visitors to the homepage instead of
// treating "q" as a username. Printed codes live at /q/{code}.
export const Route = createFileRoute("/q/")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 302 });
  },
  component: () => null,
});
