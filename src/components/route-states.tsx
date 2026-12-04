import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Panel } from "@/components/bits";
import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Panel className="mx-auto max-w-lg text-center">
      <h1 className="text-xl font-semibold">This page could not be loaded</h1>
      <p className="mt-2 text-sm text-muted-foreground">Something went wrong while fetching the data. Please try again.</p>
      <Button
        className="mt-5"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </Panel>
  );
}

export function RouteNotFound() {
  return (
    <Panel className="mx-auto max-w-lg text-center">
      <h1 className="text-xl font-semibold">Analysis not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been removed, or the link is incomplete.</p>
      <Button asChild className="mt-5">
        <Link to="/history">Open analysis history</Link>
      </Button>
    </Panel>
  );
}
