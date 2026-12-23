"use client";

import { Glide } from "@/components/fluid/glide";
import { useState } from "react";
import { ScanButton } from "@/components/scan-button";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { searchCustomers } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";

export type Found = "qr" | "email_search";

/** Find a customer by QR, email, name or mobile. */
export function CustomerSearch({ onPick, children }: { onPick: (id: string, how: Found) => void; children?: React.ReactNode }) {
  const { state } = useDemo();
  const [query, setQuery] = useState("");
  const matches = searchCustomers(state, query);
  const found = matches.slice(0, 8);
  function change(value: string, scanned = false) {
    setQuery(value);
    const [only] = searchCustomers(state, value);
    if ((scanned || value.toLowerCase().startsWith("mad:")) && only) {
      setQuery("");
      onPick(only.id, "qr");
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-2">
        <TextField label="Customer" type="search" placeholder="Email, name or mobile" autoComplete="off" value={query} onChange={change} />
        <ScanButton onScan={(v) => change(v, true)} />
      </div>
      {found.length > 0 && (
        <Glide><ul>
          {found.map((c) => (
            <li key={c.id} data-glide className="row p-0">
              <button type="button" onClick={() => { setQuery(""); onPick(c.id, "email_search"); }} className="flex min-h-14 w-full cursor-pointer rounded-xl px-3 py-3.5 items-center gap-3 text-left">
                <span className="min-w-0 grow">
                  <span className="block font-medium">{c.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">{c.email}</span>
                </span>
                {!c.verified && <Badge variant="warn">Email not verified</Badge>}
              </button>
            </li>
          ))}
        </ul></Glide>
      )}
      {matches.length > found.length && <p role="status" className="px-3 text-sm text-muted-foreground">First {found.length} of {matches.length}. Type more to narrow it.</p>}
      {query.trim() && !found.length && <p role="status" className="text-muted-foreground">No customer found.</p>}
      {children}
    </div>
  );
}
