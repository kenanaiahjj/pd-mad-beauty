import { Suspense } from "react";
import { DemoGate } from "@/components/demo-gate";
import { Loading } from "@/components/loading";
import { AdminShell } from "@/components/admin/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <DemoGate staff>
        <AdminShell>{children}</AdminShell>
      </DemoGate>
    </Suspense>
  );
}
