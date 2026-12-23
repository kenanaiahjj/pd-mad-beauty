import { Suspense } from "react";
import { DemoGate } from "@/components/demo-gate";
import { Loading } from "@/components/loading";
import { StaffShell } from "@/components/staff/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <DemoGate staff>
        <StaffShell>{children}</StaffShell>
      </DemoGate>
    </Suspense>
  );
}
