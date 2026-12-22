"use client";

import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { messageText } from "@/lib/demo/messages";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/fluid/switch";
import { act } from "@/lib/demo/act";
import { simulateOpen } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";

const STATUS = { sent: ["Sent", "secondary"], delivered: ["Delivered", "ok"], opened: ["Opened", "ok"], bounced: ["Bounced", "bad"], failed: ["Not delivered", "bad"] } as const;

export function MessagesScreen() {
  const { state: s } = useDemo();
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const rows = s.messages.filter((m) => (!channel || m.channel === channel) && (!status || m.status === status)).sort((a, b) => b.at - a.at);
  return (
    <>
      <PageTitle title="Messages" accent="sent" />
      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-3">
            <SelectField label="Channel" className="w-44" value={channel} onChange={setChannel} options={[{ value: "", label: "All" }, ...["Email", "Push", "Messenger", "SMS"].map((v) => ({ value: v, label: v }))]} />
            <SelectField label="Status" className="w-44" value={status} onChange={setStatus} options={[{ value: "", label: "All" }, ...Object.entries(STATUS).map(([value, [label]]) => ({ value, label }))]} />
          </div>
          <p className="text-muted-foreground">Critical reminders try push, then Messenger, then SMS after 5 minutes. Email is the record copy. Preview only: nothing is really sent.</p>
          <div className="flex flex-wrap gap-4">
            {(["push", "messenger"] as const).map(key => (
              <Switch key={key} label={key === "push" ? "Simulate push failure" : "Simulate Messenger failure"}
                checked={!!s.previewFailures?.[key]} onToggle={() => act(st => {
                  st.previewFailures = { ...st.previewFailures, [key]: !st.previewFailures?.[key] };
                })} />
            ))}
          </div>
          <DataTable stack="medium"
            empty="No messages match."
            head={[{ label: "Customer" }, { label: "Message" }, { label: "Channel" }, { label: "Sent" }, { label: "Status" }, { label: "Preview" }]}
            rows={rows.slice(0, 100).map((m) => {
              const c = s.customers.find(x => x.id === m.customerId);
              const title = messageText(m, c?.language ?? "en").title;
              const status = m.inboxOnly ? "Inbox only" : STATUS[m.status][0];
              const at = m.openedAt ?? m.failedAt ?? m.deliveredAt;
              return { key: m.id, cells: [
                c?.name ?? m.email ?? "Pending registration", title, m.fallback ? `${m.channel}, fallback` : m.channel, stamp(m.at),
                <div key="status"><Badge variant={m.inboxOnly ? "secondary" : STATUS[m.status][1]}>{status}</Badge>
                  {at && <p className="text-sm">{stamp(at)}</p>}
                  {m.failureReason && <p className="text-sm">{m.failureReason.replaceAll("_", " ")}</p>}
                </div>,
                m.clickedAt ? `Clicked ${stamp(m.clickedAt)}` : ["delivered", "opened"].includes(m.status) &&
                  <Button key="open" variant="outline" onClick={() => act((st, now) => simulateOpen(st, now, m.id, m.status === "opened"))}>
                    {m.status === "opened" ? "Simulate click" : "Simulate open"}
                  </Button>,
              ] };
            })}
          />
        </CardContent>
      </Card>
    </>
  );
}
