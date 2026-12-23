"use client";

import Link from "next/link";
import { PageTitle } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { amount, Figure, Figures, Progress, Task } from "@/components/overview";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { withoutAccount } from "@/lib/demo/accounts";
import { daily, monthly, weekly } from "@/lib/demo/reports";
import { peso, reconcile } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { fullDate, longDay, stamp } from "@/lib/demo/time";

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

export function OverviewScreen() {
  const { state: s } = useDemo();
  const today = daily(s, s.day).lounges;
  const week = weekly(s).lounges;
  const month = monthly(s, s.day.slice(0, 7));
  const mon = new Date(`${s.day}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  const invited = s.accounts.filter((a) => a.status === "invited").length;
  const missing = withoutAccount(s).length;
  const approvals = s.vouchers.filter((v) => v.status === "awaiting_approval").length;
  const receipts = reconcile(s, s.day).filter((r) => r.problem && r.problem !== "Waiting for approval" && !r.resolved).length;
  const todo = [
    { n: approvals, text: approvals === 1 ? "voucher is waiting for a manager" : "vouchers are waiting for a manager", note: "Approve or decline on the manager’s Today page", href: "/admin", go: "Review" },
    { n: receipts, text: receipts === 1 ? "redemption doesn’t match the POS" : "redemptions don’t match the POS", note: "Compare the receipts in Reconciliation", href: "/admin/reconciliation", go: "Check" },
    { n: invited, text: invited === 1 ? "person hasn’t joined yet" : "people haven’t joined yet", note: "Invited, no account set up", href: "/group/team", go: "Team" },
    { n: missing, text: missing === 1 ? "person on the schedule has no account" : "people on the schedule have no account", note: "Invite them so they can sign in", href: "/group/team", go: "Invite" },
  ].filter((x) => x.n);
  return (
    <>
      <PageTitle title="All three" accent="lounges" note={`${longDay(s.day)}, ${fullDate(s.day)}`}>
        <Figures>
          <Figure label="Checked in">{sum(today.map((l) => l.checkedIn))} <span className="text-base font-normal text-muted-foreground">of {sum(today.map((l) => l.bookings))}</span></Figure>
          <Figure label={`Fees, ${mon}`}>{peso(sum(month.fees.map((f) => f.collected)))}</Figure>
          <Figure label={`Points, ${mon}`}>{peso(sum(month.redemptions.map((r) => r.value)))}</Figure>
        </Figures>
      </PageTitle>
      <div className="@container"><div className="grid min-w-0 gap-3 @min-[54rem]:grid-cols-2">
        <Card className="min-w-0 gap-3">
          <CardHeader><CardTitle>Needs a look {todo.length > 0 && <span className="font-normal text-muted-foreground">{todo.length}</span>}</CardTitle></CardHeader>
          <CardContent>
            {todo.map((x) => (
              <Task key={x.text} title={`${x.n} ${x.text}`} note={x.note}>
                <Link href={x.href} aria-label={`${x.go}: ${x.n} ${x.text}`} className={buttonVariants({ variant: "outline" })}>{x.go}</Link>
              </Task>
            ))}
            {!todo.length && <p className="text-muted-foreground">Nothing right now.</p>}
          </CardContent>
        </Card>
        <Card className="min-w-0 gap-3">
          <CardHeader className="flex items-center justify-between"><CardTitle>Latest activity</CardTitle><Link href="/group/activity" className={buttonVariants({ variant: "ghost", className: "-my-2 -mr-3" })}>See all</Link></CardHeader>
          <CardContent>
            <ul>
              {s.log.toSorted((a, b) => b.at - a.at).slice(0, 4).map((e) => (
                <li key={e.id} className="row"><p className="break-words">{e.text}</p><p className="text-sm text-muted-foreground">{e.who}, {stamp(e.at)}</p></li>
              ))}
            </ul>
            {!s.log.length && <p className="text-muted-foreground">Nothing yet.</p>}
          </CardContent>
        </Card>
        <Card className="min-w-0 gap-3 @min-[54rem]:col-span-2">
          <CardHeader><CardTitle>Lounges side by side</CardTitle><CardDescription>Fees are reservation fees only. Full payments stay on each lounge’s POS.</CardDescription></CardHeader>
          <CardContent>
            <DataTable
              stack="medium"
              head={[{ label: "Lounge" }, { label: "Checked in today" }, { label: "No-shows, 7 days", right: true }, { label: "Fees this month", right: true }, { label: "Points used this month", right: true }]}
              rows={s.lounges.map((l, i) => ({ key: l.id, cells: [<span key="n" className="flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: l.color }} />{l.name}</span>, <Progress key="p" done={today[i].checkedIn} of={today[i].bookings} />, week[i].noShow, amount(month.fees[i].collected), amount(month.redemptions[i].value)] }))}
            />
          </CardContent>
        </Card>
      </div></div>
    </>
  );
}
