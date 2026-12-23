import { Suspense } from "react";
import { DemoGate } from "@/components/demo-gate";
import { Loading } from "@/components/loading";
import { GroupShell } from "@/components/group/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <DemoGate staff>
        <GroupShell>{children}</GroupShell>
      </DemoGate>
    </Suspense>
  );
}
