"use client";

import { PageTitle } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS, ROLE_IDS, ROLES } from "@/lib/demo/accounts";
import { useDemo } from "@/lib/demo/store";

export function RolesScreen() {
  const { state: s } = useDemo();
  return (
    <>
      <PageTitle title="What each role" accent="can open" />
      <div className="grid gap-3">
        <Card>
          <CardHeader><CardTitle>Access by role</CardTitle><CardDescription>Only a nurse or doctor sees health answers. That includes group admins, who can’t open them either.</CardDescription></CardHeader>
          <CardContent>
            <DataTable
              stack="wide"
              head={[{ label: "Area" }, ...ROLE_IDS.map((r) => ({ label: ROLES[r].label }))]}
              rows={ACCESS.map((a) => ({ key: a.area, cells: [a.area, ...ROLE_IDS.map((r) => <span key={r} className={a.by[r] === "No" ? "" : "font-medium text-foreground"}>{a.by[r]}</span>)] }))}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Roles</CardTitle></CardHeader>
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
