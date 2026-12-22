"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { resetDemo } from "@/lib/demo/store";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
      <h1 className="display">Something went wrong</h1>
      <p className="text-muted-foreground">Try again. If it keeps happening, reset the sample data.</p>
      <div className="flex gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Button variant="outline" onClick={() => { resetDemo(); retry(); }}>Reset sample data</Button>
      </div>
    </main>
  );
}
