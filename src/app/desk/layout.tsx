import { Suspense } from "react";
import { DemoGate } from "@/components/demo-gate";
import { Loading } from "@/components/loading";
import { DeskShell } from "@/components/desk/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <DemoGate staff>
        <DeskShell>{children}</DeskShell>
      </DemoGate>
    </Suspense>
  );
}
