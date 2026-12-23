"use client";

import { useState } from "react";
import { PageTitle, Toolbar } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { messageText } from "@/lib/demo/messages";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/fluid/switch";
import { act } from "@/lib/demo/act";
import { simulateOpen } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { Wording } from "./wording";
import { stamp } from "@/lib/demo/time";

const STATUS = { sent: ["Sent", "secondary"], delivered: ["Delivered", "ok"], opened: ["Opened", "ok"], bounced: ["Bounced", "bad"], failed: ["Not delivered", "bad"] } as const;

export function MessagesScreen() {
  const { state: s } = useDemo();
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const rows = s.messages.filter((m) => (s.customers.find((c) => c.id === m.customerId)?.name ?? m.email ?? "").toLowerCase().includes(query.trim().toLowerCase()) && (!channel || m.channel === channel) && (!status || m.status === status)).sort((a, b) => b.at - a.at);
  return (
    <>
      <PageTitle title="Messages" />
      <Toolbar>
            <TextField compact label="Search customers" placeholder="Search customers" type="search" value={query} onChange={setQuery} />
            <SelectField compact label="Channel" value={channel} onChange={setChannel} options={[{ value: "", label: "All channels" }, ...["Email", "Push", "Messenger", "SMS"].map((v) => ({ value: v, label: v }))]} />
            <SelectField compact label="Status" value={status} onChange={setStatus} options={[{ value: "", label: "Any status" }, ...Object.entries(STATUS).map(([value, [label]]) => ({ value, label }))]} />
      </Toolbar>
      <div className="grid gap-3">
      <Card>
        <CardContent>
          <DataTable stack="full"
            empty={s.messages.length ? "No messages match." : "No messages yet."}
            head={[{ label: "Customer" }, { label: "Message" }, { label: "Channel" }, { label: "Sent" }, { label: "Status" }, { label: "Preview" }]}
            page={50}
            rows={rows.map((m) => {
              const c = s.customers.find(x => x.id === m.customerId);
              const title = messageText(m, c?.language ?? "en", s.wording).title;
              const status = m.inboxOnly ? "Inbox only" : STATUS[m.status][0];
              const at = m.openedAt ?? m.failedAt ?? m.deliveredAt;
              return { key: m.id, cells: [
                c?.name ?? m.email ?? "Pending registration", title, m.fallback ? `${m.channel}, fallback` : m.channel, stamp(m.at),
                <div key="status">{!m.inboxOnly && STATUS[m.status][1] === "bad" ? <Badge variant="bad">{status}</Badge> : status}
                  {at && stamp(at) !== stamp(m.at) && <p className="text-sm text-muted-foreground">{stamp(at)}</p>}
                  {m.failureReason && <p className="text-sm text-muted-foreground first-letter:uppercase">{m.failureReason.replaceAll("_", " ")}</p>}
                </div>,
                m.clickedAt ? `Clicked ${stamp(m.clickedAt)}` : ["delivered", "opened"].includes(m.status) &&
                  <Button key="open" variant="ghost" className="-ml-4 @max-[54rem]:-mr-3 @max-[54rem]:ml-0 @max-[54rem]:pr-3" onClick={() => act((st, now) => simulateOpen(st, now, m.id, m.status === "opened"))}>
                    {m.status === "opened" ? "Simulate click" : "Simulate open"}
                  </Button>,
              ] };
            })}
          />
        </CardContent>
      </Card>
      <Wording />
      <Card className="gap-3">
        <CardHeader><CardTitle>Try a failed message</CardTitle><CardDescription>Reminders go by push, then Messenger, then SMS after 5 minutes. Preview only, nothing is sent.</CardDescription></CardHeader>
        <CardContent className="@container"><div className="grid gap-x-12 @xl:grid-cols-2">
          {(["push", "messenger"] as const).map(key => (
            <Switch key={key} className="flex-row-reverse justify-between px-0" label={key === "push" ? "Push fails" : "Messenger fails"}
              checked={!!s.previewFailures?.[key]} onToggle={() => act(st => {
                st.previewFailures = { ...st.previewFailures, [key]: !st.previewFailures?.[key] };
              })} />
          ))}
        </div></CardContent>
      </Card>
      </div>
    </>
  );
}
