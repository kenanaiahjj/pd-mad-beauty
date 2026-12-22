import { Suspense } from "react";
import { CustomerGate } from "@/components/customer/gate";
import { DemoGate } from "@/components/demo-gate";
import { Loading } from "@/components/loading";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-clip bg-background sm:shadow-[0_0_80px_rgb(35_32_33/0.08)]">
      <Suspense fallback={<Loading />}>
        <DemoGate>
          <CustomerGate>{children}</CustomerGate>
        </DemoGate>
      </Suspense>
    </div>
  );
}
