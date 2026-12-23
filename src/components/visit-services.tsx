"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { isOffered } from "@/lib/demo/catalog";
import { getBooking, getLounge, getService, getStaff, isDrip, peso, removeVisitService, serviceProblem, setVisitService, staffFor } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock } from "@/lib/demo/time";

/** Change, add or take out a visit's services, when a customer changes their mind on the phone or at the counter. */
export function VisitServices({ id, onDone }: { id: string; onDone: () => void }) {
  const { state: s, now } = useDemo();
  const b = getBooking(s, id);
  /** The service being changed, "" for a new one, or null for neither. */
  const [line, setLine] = useState<string | null>(null);
  const [pick, setPick] = useState({ serviceId: "", staffId: "" });
  const people = (serviceId: string) => (serviceId ? staffFor(s, serviceId) : []);
  const free = (lineId: string, serviceId: string) => people(serviceId).filter((x) => !serviceProblem(s, now, id, lineId, serviceId, x.id));

  function open(lineId: string) {
    const current = b.lines.find((l) => l.id === lineId);
    setLine(lineId);
    setPick(current ? { serviceId: current.serviceId, staffId: current.staffId } : { serviceId: "", staffId: "" });
  }
  /** Keeps the same person when they can do it, or else whoever is free. */
  function choose(serviceId: string) {
    const able = free(line!, serviceId);
    setPick({ serviceId, staffId: (able.find((x) => x.id === pick.staffId) ?? able[0])?.id ?? "" });
  }

  const editor = () => {
    const taken = b.lines.filter((l) => l.id !== line).map((l) => l.serviceId);
    const menu = s.services
      .filter((x) => x.kind !== "drip" && !taken.includes(x.id) && (isOffered(s, x) || x.id === pick.serviceId))
      .sort((x, y) => Number(y.loungeId === b.loungeId) - Number(x.loungeId === b.loungeId));
    const able = free(line!, pick.serviceId);
    const first = people(pick.serviceId)[0];
    const problem = pick.serviceId && !able.length ? (first ? serviceProblem(s, now, id, line!, pick.serviceId, first.id) : "Nobody does this service right now.") : "";
    const old = b.lines.find((l) => l.id === line);
    const same = old?.serviceId === pick.serviceId && old.staffId === pick.staffId;
    return (
      <div className="flex flex-col gap-4 rounded-2xl bg-muted p-4 [&_button[role=combobox]]:bg-card">
        <SelectField label="Service" value={pick.serviceId} onChange={choose} options={[...(line ? [] : [{ value: "", label: "Choose" }]), ...menu.map((x) => ({ value: x.id, label: `${x.name}, ${x.minutes} min${x.loungeId === b.loungeId ? "" : `, ${getLounge(s, x.loungeId).short}`}` }))]} />
        {able.length > 0 && <SelectField label="With" value={pick.staffId} onChange={(staffId) => setPick({ ...pick, staffId })} options={able.map((x) => ({ value: x.id, label: x.name }))} />}
        {problem && <p role="status" className="text-bad-foreground">{people(pick.serviceId).length > 1 && problem.includes("isn't free") ? "Nobody who does this is free then." : problem}</p>}
        <div className="flex gap-2">
          <Button disabled={!pick.serviceId || !able.some((x) => x.id === pick.staffId) || same} onClick={() => act((st, at) => setVisitService(st, at, id, line!, pick.serviceId, pick.staffId), line ? "Service changed" : "Service added").ok && setLine(null)}>{line ? "Change service" : "Add service"}</Button>
          <Button variant="ghost" onClick={() => setLine(null)}>Back</Button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {b.lines.map((l) => {
        const service = getService(s, l.serviceId);
        if (line === l.id) return <div key={l.id}>{editor()}</div>;
        const fixed = l.done || isDrip(s, [l.serviceId]);
        return (
          <div key={l.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-40 grow"><span className="block font-medium">{service.name}</span><span className="block text-sm text-muted-foreground">{clock(l.start)}, {getStaff(s, l.staffId).name}, {peso(l.price)}</span></span>
            {fixed ? <span className="text-sm text-muted-foreground">{l.done ? "Finished" : "Needs its own booking"}</span> : <>
              <Button variant="outline" aria-label={`Change ${service.name}`} onClick={() => open(l.id)}>Change</Button>
              {b.lines.length > 1 && <Button variant="ghost" aria-label={`Remove ${service.name}`} onClick={() => act((st, at) => removeVisitService(st, at, id, l.id), `${service.name} removed`)}>Remove</Button>}
            </>}
          </div>
        );
      })}
      {b.fee > 0 && <p className="text-sm text-muted-foreground">The reservation fee stays the same.</p>}
      {/* One way out at a time: the open editor has its own Back */}
      {line === "" ? editor() : line === null && <div className="flex gap-2"><Button variant="outline" onClick={() => open("")}><Plus data-icon="inline-start" />Add a service</Button><Button variant="ghost" onClick={onDone}>Done</Button></div>}
    </div>
  );
}
