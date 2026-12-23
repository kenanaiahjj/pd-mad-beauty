"use client";

import { PageTitle } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS, ROLE_IDS, ROLES } from "@/lib/demo/accounts";
import { useDemo } from "@/lib/demo/store";

export function RolesScreen() {
  const { state: s } = useDemo();
  return (
    <>
      <PageTitle title="Roles" />
      <div className="grid gap-3">
        <Card className="gap-3">
          <CardHeader><CardTitle>What each role can open</CardTitle></CardHeader>
          <CardContent>
            <DataTable
              stack="wide"
              head={[{ label: "Area" }, ...ROLE_IDS.map((r) => ({ label: ROLES[r].label }))]}
              rows={ACCESS.map((a) => ({ key: a.area, cells: [a.area, ...ROLE_IDS.map((r) => a.by[r] === "No" ? <span key={r}><span aria-hidden data-none>—</span><span className="sr-only">No</span></span> : <span key={r} className="text-foreground">{a.by[r]}</span>)] }))}
            />
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Who has them</CardTitle></CardHeader>
          <CardContent>
            <dl>
              {ROLE_IDS.map((r) => {
                const n = s.accounts.filter((a) => a.role === r && a.status !== "off").length;
                return <div key={r} className="row flex flex-wrap items-baseline gap-x-6 gap-y-1"><dt className="basis-40 font-medium">{ROLES[r].label}</dt><dd className="grow basis-60 text-muted-foreground">{ROLES[r].summary}</dd><dd className="tabular-nums">{n} {n === 1 ? "person" : "people"}</dd></div>;
              })}
            </dl>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
