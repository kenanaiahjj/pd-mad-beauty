"use client";

import { useState } from "react";
import { PageTitle, Toolbar } from "@/components/app-shell";
import { csvHref, DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AREAS } from "@/lib/demo/log";
import { useDemo } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";

const PAGE = 25;

export function ActivityScreen() {
  const { state: s } = useDemo();
  const [person, setPerson] = useState("");
  const [lounge, setLounge] = useState("");
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(PAGE);
  const names = [...new Set(s.log.map((e) => e.who))].sort();
  const place = (id: string) => s.lounges.find((l) => l.id === id)?.name ?? "All lounges";
  const text = query.trim().toLowerCase();
  const found = s.log
    .filter((e) => (!person || e.who === person) && (!lounge || e.loungeId === lounge) && (!area || e.area === area) && (!text || `${e.text} ${e.who}`.toLowerCase().includes(text)))
    .sort((a, b) => b.at - a.at);
  const pick = (set: (v: string) => void) => (v: string) => { set(v); setShow(PAGE); };
  const filtered = !!(person || lounge || area || text);
  return (
    <>
      <PageTitle title="Activity log" note="By staff. Can’t be edited or deleted.">
        <a className={buttonVariants({ variant: "outline" })} download={`activity-${s.day}.csv`} href={csvHref([["When", "Who", "What", "Area", "Lounge"], ...found.map((e) => [stamp(e.at), e.who, e.text, e.area, place(e.loungeId)])])}>Export</a>
      </PageTitle>
      <Toolbar>
            <TextField compact label="Search" placeholder="Search" type="search" value={query} onChange={pick(setQuery)} />
            <SelectField compact label="Who" value={person} onChange={pick(setPerson)} options={[{ value: "", label: "Everyone" }, ...names.map((n) => ({ value: n, label: n }))]} />
            <SelectField compact label="Area" value={area} onChange={pick(setArea)} options={[{ value: "", label: "All areas" }, ...AREAS.map((a) => ({ value: a, label: a }))]} />
            <SelectField compact label="Lounge" value={lounge} onChange={pick(setLounge)} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
            <p role="status" className="self-center px-2 text-sm text-muted-foreground tabular-nums">{found.length} {found.length === 1 ? "entry" : "entries"}</p>
      </Toolbar>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <DataTable
            stack="wide"
            empty={filtered ? "Nothing matches these filters." : "Nothing yet."}
            head={[{ label: "What" }, { label: "Who" }, { label: "When" }, { label: "Area" }, { label: "Lounge" }]}
            rows={found.slice(0, show).map((e) => ({ key: e.id, cells: [<span key="t" className="block min-w-56 whitespace-normal break-words">{e.text}</span>, e.who, stamp(e.at), e.area, place(e.loungeId)] }))}
          />
          {found.length > show && <Button variant="outline" className="self-center" onClick={() => setShow(show + PAGE)}>Show more</Button>}
        </CardContent>
      </Card>
    </>
  );
}
